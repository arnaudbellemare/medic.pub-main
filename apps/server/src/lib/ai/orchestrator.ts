import { prepareAiInference } from './inference-contracts';
import { buildAiTaskPrompt } from './tasks';
import { createAiGatewayConfigFromEnv, runAiCompletion } from './gateway';
import { summarizeClinicalContextPackage } from './context-package';
import { validateAiTaskOutput } from './output-schemas';
import { observeDuration, observeEvent } from '../observability';
import type { PolicyDecision } from '../access-policy';
import type { ClinicalContextPackage } from './context-package';
import type { AiContextEvidence, PreparedAiInference } from './inference-contracts';
import type { AiGatewayConfig, AiGatewayResponse, AiProvider } from './gateway';
import type { AiTaskKind } from './tasks';
import type { AiTaskOutput } from './output-schemas';
import type { DocumentSummaryOutput } from './output-schemas';
import {
  and,
  aiInferenceEvidence,
  aiInferenceRun,
  aiSuggestion,
  db,
  eq,
  evidenceEdge,
  evidenceNode,
  type AiSuggestionInsert
} from '@repo/database';

export type RunAiTaskInput = {
  profileId: string;
  organizationId?: string | null;
  clinicId?: string | null;
  requestedBy: string;
  policyDecision: PolicyDecision;
  task: {
    kind: AiTaskKind;
    patientLabel?: string;
    locale?: string;
    context?: Record<string, unknown>;
  };
  evidence: AiContextEvidence[];
  contextPackage: ClinicalContextPackage;
  model?: {
    provider?: AiProvider;
    name?: string;
    version?: string;
  };
};

export type RunAiTaskResult = {
  prepared: PreparedAiInference;
  response?: AiGatewayResponse;
  parsedOutput?: AiTaskOutput;
  skippedReason?: 'REJECTED_BY_POLICY';
};

export type PersistAiTaskResultInput = {
  runResult: RunAiTaskResult;
  profileId: string;
  taskKind: AiTaskKind;
  reviewItemId?: string | null;
  suggestion?: {
    title: string;
    summary: string;
    recommendation: string;
    metadata?: Record<string, unknown>;
  };
};

export type ReviewAiSuggestionInput = {
  suggestionId: string;
  profileId: string;
  reviewedBy: string;
  decision: 'ACCEPTED' | 'REJECTED';
  reason?: string;
};

export const prepareAndRunAiTask = async (
  input: RunAiTaskInput,
  config: AiGatewayConfig = createAiGatewayConfigFromEnv(),
  fetcher: typeof fetch = fetch
): Promise<RunAiTaskResult> => {
  const taskPrompt = buildAiTaskPrompt({
    kind: input.task.kind,
    patientLabel: input.task.patientLabel,
    locale: input.task.locale,
    evidence: input.evidence,
    taskContext: {
      clinicalContextPackage: input.contextPackage,
      ...(input.task.context ?? {})
    }
  });
  const promptForHash = JSON.stringify(taskPrompt.messages);
  const provider = input.model?.provider ?? config.defaultProvider;
  const modelName = input.model?.name ?? config.defaultModel;

  const prepared = prepareAiInference({
    profileId: input.profileId,
    organizationId: input.organizationId,
    clinicId: input.clinicId,
    requestedBy: input.requestedBy,
    purpose: taskPrompt.purpose,
    policyDecision: input.policyDecision,
    prompt: promptForHash,
    evidence: input.evidence,
    model: {
      provider,
      name: modelName,
      version: input.model?.version
    }
  });

  if (!input.policyDecision.allowed) {
    observeEvent('ai.failure', {
      taskKind: input.task.kind,
      profileId: input.profileId,
      reason: input.policyDecision.reason
    });

    return {
      prepared,
      skippedReason: 'REJECTED_BY_POLICY'
    };
  }

  const startedAt = Date.now();
  let response: AiGatewayResponse;

  try {
    response = await runAiCompletion(
      {
        provider,
        model: modelName,
        messages: taskPrompt.messages
      },
      config,
      fetcher
    );
    observeDuration('ai.request', startedAt, {
      taskKind: input.task.kind,
      profileId: input.profileId,
      provider,
      model: modelName
    });
  } catch (error) {
    observeEvent(
      'ai.failure',
      {
        taskKind: input.task.kind,
        profileId: input.profileId,
        provider,
        model: modelName,
        error: error instanceof Error ? error.message : 'unknown'
      },
      'error'
    );
    throw error;
  }

  return {
    prepared,
    response,
    parsedOutput: validateAiTaskOutput(input.task.kind, parseAiJsonObject(response.content))
  };
};

export const parseAiJsonObject = (content: string): Record<string, unknown> => {
  let parsed: unknown;

  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error('AI provider returned output that was not valid JSON.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('AI provider returned JSON that was not an object.');
  }

  return parsed as Record<string, unknown>;
};

export const persistAiTaskResult = async ({
  runResult,
  profileId,
  taskKind,
  reviewItemId,
  suggestion
}: PersistAiTaskResultInput) => {
  const now = new Date().toISOString();

  return await db.transaction(async (tx) => {
    const [run] = await tx
      .insert(aiInferenceRun)
      .values({
        ...runResult.prepared.inferenceRun,
        status: runResult.skippedReason ? 'REJECTED_BY_POLICY' : 'COMPLETED',
        startedAt: now,
        completedAt: now,
        outputSummary: runResult.parsedOutput
          ? {
              taskKind,
              provider: runResult.response?.provider,
              model: runResult.response?.model,
              result: runResult.parsedOutput
            }
          : undefined,
        metadata: runResult.prepared.contextManifest
      })
      .returning();

    if (!run) {
      throw new Error('Failed to persist AI inference run.');
    }

    if (runResult.prepared.evidenceLinks.length > 0) {
      await tx.insert(aiInferenceEvidence).values(
        runResult.prepared.evidenceLinks.map((link) => ({
          ...link,
          inferenceRunId: run.id
        }))
      );
    }

    if (runResult.parsedOutput && suggestion) {
      const suggestionValues: AiSuggestionInsert = {
        inferenceRunId: run.id,
        profileId,
        reviewItemId: reviewItemId ?? undefined,
        status: 'NEEDS_REVIEW',
        title: suggestion.title,
        summary: suggestion.summary,
        recommendation: suggestion.recommendation,
        metadata: {
          taskKind,
          output: runResult.parsedOutput,
          context: runResult.prepared.contextManifest,
          ...(suggestion.metadata ?? {})
        }
      };

      const [createdSuggestion] = await tx.insert(aiSuggestion).values(suggestionValues).returning();

      return {
        inferenceRun: run,
        aiSuggestion: createdSuggestion,
        outputEvidenceNodeId: undefined
      };
    }

    return {
      inferenceRun: run,
      aiSuggestion: undefined,
      outputEvidenceNodeId: undefined
    };
  });
};

export const buildDocumentSummarySuggestion = (
  output: DocumentSummaryOutput,
  contextPackage: ClinicalContextPackage
): PersistAiTaskResultInput['suggestion'] => ({
  title: 'AI document summary',
  summary: output.summary,
  recommendation: output.needsHumanReview
    ? 'Review the AI summary, confirm key findings, and decide whether this belongs on the patient timeline.'
    : 'Review the AI summary before using it in the clinical workflow.',
  metadata: {
    keyFindings: output.keyFindings,
    abnormalSignals: output.abnormalSignals,
    timelineCandidate: output.timelineCandidate,
    contextSummary: summarizeClinicalContextPackage(contextPackage)
  }
});

export const reviewAiSuggestion = async ({
  suggestionId,
  profileId,
  reviewedBy,
  decision,
  reason
}: ReviewAiSuggestionInput) => {
  const now = new Date().toISOString();

  return await db.transaction(async (tx) => {
    const existingSuggestion = await tx.query.aiSuggestion.findFirst({
      where(fields, operators) {
        return operators.and(operators.eq(fields.id, suggestionId), operators.eq(fields.profileId, profileId));
      }
    });

    if (!existingSuggestion) {
      throw new Error('AI suggestion not found.');
    }

    if (existingSuggestion.status !== 'NEEDS_REVIEW' && existingSuggestion.status !== 'DRAFT') {
      throw new Error('AI suggestion has already been reviewed.');
    }

    if (decision === 'REJECTED') {
      const [updatedSuggestion] = await tx
        .update(aiSuggestion)
        .set({
          status: 'REJECTED',
          reviewedBy,
          reviewedAt: now,
          reviewReason: reason,
          updatedAt: now
        })
        .where(and(eq(aiSuggestion.id, suggestionId), eq(aiSuggestion.profileId, profileId)))
        .returning();

      return {
        suggestion: updatedSuggestion,
        outputEvidenceNode: undefined
      };
    }

    const [outputEvidenceNode] = await tx
      .insert(evidenceNode)
      .values({
        profileId,
        type: 'AI_OUTPUT',
        title: existingSuggestion.title,
        summary: existingSuggestion.summary,
        authoredBy: reviewedBy,
        authoredAt: now,
        signedAt: now,
        metadata: {
          inferenceRunId: existingSuggestion.inferenceRunId,
          suggestionId: existingSuggestion.id,
          reviewReason: reason,
          originalSuggestion: {
            title: existingSuggestion.title,
            summary: existingSuggestion.summary,
            recommendation: existingSuggestion.recommendation,
            metadata: existingSuggestion.metadata
          }
        }
      })
      .returning();

    if (!outputEvidenceNode) {
      throw new Error('Failed to create AI output evidence node.');
    }

    const inputEvidenceLinks = await tx.query.aiInferenceEvidence.findMany({
      where(fields, operators) {
        return operators.eq(fields.inferenceRunId, existingSuggestion.inferenceRunId);
      }
    });

    if (inputEvidenceLinks.length > 0) {
      await tx.insert(evidenceEdge).values(
        inputEvidenceLinks.map((link) => ({
          profileId,
          fromEvidenceNodeId: link.evidenceNodeId,
          toEvidenceNodeId: outputEvidenceNode.id,
          relationship: 'GENERATED_BY_AI' as const,
          createdBy: reviewedBy,
          metadata: {
            inferenceRunId: existingSuggestion.inferenceRunId,
            suggestionId: existingSuggestion.id
          }
        }))
      );
    }

    const [updatedSuggestion] = await tx
      .update(aiSuggestion)
      .set({
        status: 'ACCEPTED',
        evidenceNodeId: outputEvidenceNode.id,
        reviewedBy,
        reviewedAt: now,
        reviewReason: reason,
        updatedAt: now
      })
      .where(and(eq(aiSuggestion.id, suggestionId), eq(aiSuggestion.profileId, profileId)))
      .returning();

    return {
      suggestion: updatedSuggestion,
      outputEvidenceNode
    };
  });
};
