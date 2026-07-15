import { buildOverdueChanges, buildPatientDelta, toPreVisitBriefContext } from './patient-context';
import { describe, expect, it } from 'vitest';

describe('patient delta', () => {
  it('includes only changes after the anchor, deduplicates sources, and sorts newest first', () => {
    const changes = buildPatientDelta('2026-07-01T00:00:00.000Z', [
      { id: 'old', category: 'DOCUMENT', summary: 'Old', occurredAt: '2026-06-30T00:00:00.000Z' },
      { id: 'lab-1', category: 'LAB_RESULT', summary: 'First', occurredAt: '2026-07-02T00:00:00.000Z' },
      { id: 'lab-1', category: 'LAB_RESULT', summary: 'Corrected', occurredAt: '2026-07-03T00:00:00.000Z', kind: 'CORRECTED' },
      { id: 'msg-1', category: 'PORTAL_MESSAGE', summary: 'New message', occurredAt: '2026-07-04T00:00:00.000Z' }
    ]);
    expect(changes).toHaveLength(2);
    expect(changes.map(change => change.sourceId)).toEqual(['msg-1', 'lab-1']);
    expect(changes[1]?.kind).toBe('CORRECTED');
  });

  it('excludes superseded evidence and marks superseding records as corrections', () => {
    const changes = buildPatientDelta(
      '2026-07-01T00:00:00.000Z',
      [
        { id: 'old-report', category: 'LAB_RESULT', summary: 'Initial report', occurredAt: '2026-07-02T00:00:00.000Z',
          evidenceNodeIds: ['node-superseded'] },
        { id: 'amended-report', category: 'LAB_RESULT', summary: 'Amended report', occurredAt: '2026-07-03T00:00:00.000Z',
          evidenceNodeIds: ['node-correcting'] },
        { id: 'unrelated', category: 'DOCUMENT', summary: 'Referral letter', occurredAt: '2026-07-04T00:00:00.000Z',
          evidenceNodeIds: ['node-other'] }
      ],
      {
        supersededEvidenceNodeIds: new Set(['node-superseded']),
        correctingEvidenceNodeIds: new Set(['node-correcting'])
      }
    );
    expect(changes.map(change => change.sourceId)).toEqual(['unrelated', 'amended-report']);
    const amended = changes.find(change => change.sourceId === 'amended-report');
    expect(amended?.kind).toBe('CORRECTED');
    expect(amended?.requiresReview).toBe(true);
    expect(changes.find(change => change.sourceId === 'unrelated')?.kind).toBe('NEW');
  });

  it('derives OVERDUE changes from open items past their due date', () => {
    const overdue = buildOverdueChanges(
      [
        { id: 'review-1', title: 'Review echo results', dueAt: '2026-07-05T00:00:00.000Z' },
        { id: 'review-2', title: 'Future follow-up', dueAt: '2026-08-01T00:00:00.000Z' },
        { id: 'review-3', title: 'No due date' }
      ],
      '2026-07-10T00:00:00.000Z'
    );
    expect(overdue).toHaveLength(1);
    expect(overdue[0]).toMatchObject({ kind: 'OVERDUE', sourceId: 'review-1', requiresReview: true });
  });

  it('keeps brief input separated into recorded changes and missing information', () => {
    const brief = toPreVisitBriefContext({
      profileId: 'p1', generatedAt: '2026-07-10T00:00:00Z',
      anchor: { type: 'TIMESTAMP', occurredAt: '2026-07-01T00:00:00Z' },
      patient: { displayName: 'Patient', dateOfBirthKnown: true }, lastEncounter: null,
      changes: [{ kind: 'NEW', category: 'LAB_RESULT', summary: 'Lab received',
        occurredAt: '2026-07-02T00:00:00Z', evidenceNodeIds: ['e1'], requiresReview: true }],
      evidence: [], openItems: [], missingInformation: ['Medication list unavailable'], sourceWatermark: 'watermark'
    });
    expect(brief.recordedChanges[0]?.evidenceNodeIds).toEqual(['e1']);
    expect(brief.missingInformation).toEqual(['Medication list unavailable']);
  });
});
