import { referenceSpecialtyPacks, validateSpecialtyPack } from './pack-contract';
import { describe, expect, it } from 'vitest';

describe('specialty pack contract', () => {
  it('compiles every FlexCare specialty through one public contract', () => {
    expect(referenceSpecialtyPacks.map(pack => pack.key)).toEqual([
      'cardiology', 'chiropractic', 'osteopathy', 'nephrology', 'precision-pharmacology'
    ]);
    expect(referenceSpecialtyPacks.every(pack => pack.workflows.length > 0)).toBe(true);
  });

  it('rejects arbitrary executable fields', () => {
    expect(() => validateSpecialtyPack({ ...referenceSpecialtyPacks[0], script: 'process.exit()' }))
      .toThrow(/Unrecognized key/);
  });

  it('proves cardiology and chiropractic use the same generic FORM contract', () => {
    for (const key of ['cardiology', 'chiropractic']) {
      const pack = referenceSpecialtyPacks.find(candidate => candidate.key === key)!;
      const formKeys = new Set(pack.forms.map(form => form.key));
      const formSteps = pack.workflows.flatMap(workflow => workflow.steps).filter(step => step.type === 'FORM');
      expect(formSteps.length).toBeGreaterThan(0);
      expect(formSteps.every(step => step.formKey && formKeys.has(step.formKey))).toBe(true);
    }
  });

  it('accepts an administrator-supplied specialty without a code-specific page', () => {
    const source = referenceSpecialtyPacks.find(pack => pack.key === 'chiropractic')!;
    const uploaded = validateSpecialtyPack({
      ...source,
      key: 'sports-medicine',
      displayName: 'Sports medicine',
      specialty: { key: 'sports-medicine', displayName: 'Sports medicine' }
    });
    expect(uploaded.key).toBe('sports-medicine');
    expect(uploaded.forms[0]?.schema).toMatchObject({ type: 'object' });
  });
});
