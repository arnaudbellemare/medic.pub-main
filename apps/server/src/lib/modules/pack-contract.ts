import { compileWorkflowDefinition, workflowDefinitionContractSchema } from '../workflow/definition-compiler';
import { z } from 'zod';

export const specialtyPackSchema = z.object({
  key: z.string().regex(/^[a-z][a-z0-9_-]*$/),
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  displayName: z.string().min(1).max(160),
  description: z.string().max(2000),
  specialty: z.object({ key: z.string().regex(/^[a-z][a-z0-9_-]*$/), displayName: z.string().min(1) }).strict(),
  minimumPlatformVersion: z.string().regex(/^\d+\.\d+\.\d+$/),
  dependencies: z.array(z.string()).default([]),
  appointmentTypes: z.array(z.string()).min(1),
  forms: z.array(z.object({
    key: z.string().regex(/^[a-z][a-z0-9_-]*$/), version: z.string().regex(/^\d+\.\d+\.\d+$/),
    title: z.string().min(1).max(200), description: z.string().max(2000).default(''),
    schema: z.record(z.string(), z.unknown()), uiSchema: z.record(z.string(), z.unknown()).default({}),
    terminologyBindings: z.record(z.string(), z.unknown()).default({}), validationRules: z.record(z.string(), z.unknown()).default({})
  })).default([]),
  workflows: z.array(workflowDefinitionContractSchema).min(1),
  permissions: z.record(z.string(), z.array(z.string())).default({}),
  dashboardMetrics: z.array(z.string()).default([])
}).strict();

export type SpecialtyPack = z.infer<typeof specialtyPackSchema>;

export const validateSpecialtyPack = (input: unknown): SpecialtyPack => {
  const pack = specialtyPackSchema.parse(input);
  pack.workflows.forEach(compileWorkflowDefinition);
  const formKeys = new Set(pack.forms.map(form => form.key));
  for (const workflow of pack.workflows) {
    for (const step of workflow.steps) {
      if (step.type === 'FORM' && step.formKey && !formKeys.has(step.formKey)) {
        throw new Error(`Workflow ${workflow.key} references missing form ${step.formKey}.`);
      }
    }
  }
  return pack;
};

const createWorkflow = (key: string, title: string, specialty: string, steps: Array<{ key: string; type: 'FORM' | 'TASK' | 'REVIEW' | 'WAIT'; title: string; role?: 'ADMIN' | 'DOCTOR' | 'NURSE' | 'TECHNICIAN'; formKey?: string; requiresSignature?: boolean }>) => ({
  key, version: '1.0.0', title, description: `${specialty} reference workflow`, initialStepKey: steps[0]!.key,
  steps: steps.map(step => ({ key: step.key, type: step.type, title: step.title, assignedRole: step.role, formKey: step.formKey, metadata: step.requiresSignature ? { requiresSignature: true } : {} })),
  transitions: steps.map((step, index) => ({
    fromStepKey: step.key, action: index === steps.length - 1 ? 'complete' : 'continue',
    toStepKey: steps[index + 1]?.key ?? null
  }))
});

export const referenceSpecialtyPacks = [
  {
    key: 'cardiology', version: '1.0.0', displayName: 'Cardiology',
    description: 'Pre-visit preparation, diagnostic review, clinical follow-up, and patient instructions.',
    specialty: { key: 'cardiology', displayName: 'Cardiology' }, minimumPlatformVersion: '1.0.0', dependencies: ['core'],
    appointmentTypes: ['CARDIOLOGY_ASSESSMENT', 'CARDIOLOGY_FOLLOW_UP'],
    forms: [{ key: 'cardiology_follow_up_review', version: '1.0.0', title: 'Cardiology follow-up review', description: 'Structured symptoms, blood pressure, and plan review.', schema: { type: 'object', required: ['symptoms', 'systolic', 'diastolic', 'plan'], properties: { symptoms: { type: 'string', title: 'Symptoms since last visit' }, systolic: { type: 'integer', title: 'Systolic blood pressure', minimum: 40, maximum: 300 }, diastolic: { type: 'integer', title: 'Diastolic blood pressure', minimum: 20, maximum: 200 }, plan: { type: 'string', title: 'Clinical plan' } } }, uiSchema: { order: ['symptoms', 'systolic', 'diastolic', 'plan'], plan: { widget: 'textarea' } } }],
    workflows: [createWorkflow('cardiology_follow_up', 'Cardiology follow-up', 'Cardiology', [
      { key: 'prepare_chart', type: 'TASK', title: 'Prepare chart', role: 'NURSE' },
      { key: 'review_changes', type: 'FORM', title: 'Review changes since last appointment', role: 'DOCTOR', formKey: 'cardiology_follow_up_review', requiresSignature: true },
      { key: 'patient_instructions', type: 'TASK', title: 'Prepare patient instructions', role: 'NURSE' }
    ]), createWorkflow('vad_follow_up', 'VAD guided follow-up', 'Cardiology', [
      { key: 'device_and_vitals', type: 'TASK', title: 'Capture device parameters and current vitals', role: 'NURSE' },
      { key: 'risk_review', type: 'REVIEW', title: 'Review bleeding and thrombosis risk', role: 'DOCTOR' },
      { key: 'treatment_review', type: 'REVIEW', title: 'Review antithrombotic treatment', role: 'DOCTOR' },
      { key: 'plan_and_summary', type: 'TASK', title: 'Approve plan and timestamped care summary', role: 'DOCTOR' }
    ])], permissions: { DOCTOR: ['workflow.transition', 'encounter.sign'], NURSE: ['workflow.transition'] },
    dashboardMetrics: ['open_follow_ups', 'results_awaiting_review', 'overdue_referrals']
  },
  {
    key: 'chiropractic', version: '1.0.0', displayName: 'Chiropractic',
    description: 'Intake, function assessment, treatment sessions, care-plan milestones, and reassessment.',
    specialty: { key: 'chiropractic', displayName: 'Chiropractic' }, minimumPlatformVersion: '1.0.0', dependencies: ['core'],
    appointmentTypes: ['CHIROPRACTIC_INTAKE', 'TREATMENT_SESSION', 'OUTCOME_REASSESSMENT'],
    forms: [{ key: 'chiropractic_intake', version: '1.0.0', title: 'Chiropractic intake and function', description: 'Structured pain and functional assessment.', schema: { type: 'object', required: ['region', 'painScore', 'functionalLimitations', 'consent'], properties: { region: { type: 'string', title: 'Primary region', enum: ['neck', 'upper_back', 'lower_back', 'other'] }, painScore: { type: 'integer', title: 'Pain score', minimum: 0, maximum: 10 }, functionalLimitations: { type: 'string', title: 'Functional limitations' }, consent: { type: 'boolean', title: 'Treatment consent confirmed' } } }, uiSchema: { order: ['region', 'painScore', 'functionalLimitations', 'consent'], functionalLimitations: { widget: 'textarea' } } }],
    workflows: [createWorkflow('chiropractic_care_plan', 'Chiropractic care plan', 'Chiropractic', [
      { key: 'intake', type: 'FORM', title: 'Complete intake and consent', role: 'TECHNICIAN', formKey: 'chiropractic_intake' },
      { key: 'assessment', type: 'REVIEW', title: 'Review pain and function assessment', role: 'DOCTOR' },
      { key: 'care_plan', type: 'TASK', title: 'Document care plan', role: 'DOCTOR' },
      { key: 'reassessment', type: 'REVIEW', title: 'Record outcome reassessment', role: 'DOCTOR' }
    ])], permissions: { DOCTOR: ['workflow.transition', 'encounter.sign'], TECHNICIAN: ['workflow.transition'] },
    dashboardMetrics: ['active_care_plans', 'reassessments_due', 'patient_reported_outcomes']
  },
  {
    key: 'osteopathy', version: '1.0.0', displayName: 'Osteopathy',
    description: 'Structural assessment, treatment plan, session documentation, and outcome follow-up.',
    specialty: { key: 'osteopathy', displayName: 'Osteopathy' }, minimumPlatformVersion: '1.0.0', dependencies: ['core'],
    appointmentTypes: ['OSTEOPATHY_ASSESSMENT', 'OSTEOPATHY_SESSION', 'OSTEOPATHY_FOLLOW_UP'],
    workflows: [createWorkflow('osteopathy_care_plan', 'Osteopathy care plan', 'Osteopathy', [
      { key: 'structural_assessment', type: 'REVIEW', title: 'Complete structural assessment', role: 'DOCTOR' },
      { key: 'treatment_plan', type: 'TASK', title: 'Document treatment plan', role: 'DOCTOR' },
      { key: 'follow_up', type: 'REVIEW', title: 'Review patient outcome', role: 'DOCTOR' }
    ])], permissions: { DOCTOR: ['workflow.transition', 'encounter.sign'] },
    dashboardMetrics: ['active_care_plans', 'follow_ups_due']
  },
  {
    key: 'nephrology', version: '1.0.0', displayName: 'Nephrology & dialysis',
    description: 'Chronic hemodialysis sessions, access checks, treatment parameters, and physician validation.',
    specialty: { key: 'nephrology', displayName: 'Nephrology' }, minimumPlatformVersion: '1.0.0', dependencies: ['core'],
    appointmentTypes: ['HEMODIALYSIS_SESSION', 'NEPHROLOGY_FOLLOW_UP'],
    workflows: [createWorkflow('hemodialysis_session', 'Hemodialysis guided session', 'Nephrology', [
      { key: 'pre_session', type: 'TASK', title: 'Verify identity, access, weight, and pre-session vitals', role: 'NURSE' },
      { key: 'configure_session', type: 'TASK', title: 'Record prescription and machine parameters', role: 'TECHNICIAN' },
      { key: 'monitor_session', type: 'WAIT', title: 'Monitor treatment and adverse events', role: 'NURSE' },
      { key: 'post_session', type: 'TASK', title: 'Record post-session weight and access status', role: 'NURSE' },
      { key: 'physician_validation', type: 'REVIEW', title: 'Review and sign the session summary', role: 'DOCTOR' }
    ])], permissions: { DOCTOR: ['workflow.transition', 'encounter.sign'], NURSE: ['workflow.transition'], TECHNICIAN: ['workflow.transition'] },
    dashboardMetrics: ['sessions_today', 'access_alerts', 'physician_reviews_due']
  },
  {
    key: 'precision-pharmacology', version: '1.0.0', displayName: 'Precision pharmacology referrals',
    description: 'Secure partner access, examination requests, specimen receipt, OCR, specialist review, physician approval, and result release.',
    specialty: { key: 'clinical-pharmacology', displayName: 'Clinical pharmacology' }, minimumPlatformVersion: '1.0.0', dependencies: ['core'],
    appointmentTypes: ['EXTERNAL_TEST_REQUEST', 'PHARMACOLOGY_REVIEW'],
    workflows: [createWorkflow('external_pharmacology_request', 'External pharmacology examination', 'Clinical pharmacology', [
      { key: 'access_request', type: 'TASK', title: 'Verify partner access request', role: 'ADMIN' },
      { key: 'examination_request', type: 'TASK', title: 'Validate examination request and patient consent', role: 'ADMIN' },
      { key: 'hospital_approval', type: 'REVIEW', title: 'Approve request and issue secure submission link', role: 'ADMIN' },
      { key: 'receipt_and_digitization', type: 'TASK', title: 'Receive specimen and verify OCR documents', role: 'TECHNICIAN' },
      { key: 'pharmacologist_validation', type: 'REVIEW', title: 'Validate analysis and interpretation', role: 'DOCTOR' },
      { key: 'physician_approval', type: 'REVIEW', title: 'Approve clinical result for release', role: 'DOCTOR' },
      { key: 'results_release', type: 'TASK', title: 'Release results through the secure partner link', role: 'ADMIN' }
    ])], permissions: { ADMIN: ['workflow.transition'], DOCTOR: ['workflow.transition', 'encounter.sign'], TECHNICIAN: ['workflow.transition'] },
    dashboardMetrics: ['partner_requests', 'specimens_in_transit', 'results_awaiting_approval']
  }
].map(validateSpecialtyPack);

export const getReferenceSpecialtyPack = (key: string) => referenceSpecialtyPacks.find(pack => pack.key === key);
