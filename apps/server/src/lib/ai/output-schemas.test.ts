import { describe, expect, it } from 'vitest';
import { validateAiTaskOutput } from './output-schemas';

describe('AI output validation schemas', () => {
  it('accepts strict document summary output', () => {
    const output = validateAiTaskOutput('document-summarization', {
      summary: 'Lab report mentions an elevated glucose value.',
      keyFindings: ['Glucose elevated'],
      dates: ['2026-06-14'],
      abnormalSignals: ['Glucose above reference range'],
      timelineCandidate: true,
      needsHumanReview: true
    });

    expect(output.summary).toContain('Lab report');
  });

  it('rejects unsafe or incomplete document summary output', () => {
    expect(() =>
      validateAiTaskOutput('document-summarization', {
        summary: 'Looks fine'
      })
    ).toThrow();
  });

  it('requires diagnosis support to remain non-final and evidence-oriented', () => {
    const output = validateAiTaskOutput('diagnosis-support-assistant', {
      considerations: ['Review differential with clinician'],
      supportingEvidence: ['00000000-0000-4000-8000-000000000001'],
      contradictingEvidence: [],
      suggestedQuestions: ['Any recent medication changes?'],
      safetyDisclaimer: 'This is not a diagnosis and requires clinician review.'
    });

    expect(output.safetyDisclaimer).toContain('not a diagnosis');
  });
});
