import { describe, expect, it } from 'vitest';
import { parseFormSchema, validateFormResponse } from './schema-validator';

const schema = {
  type: 'object',
  required: ['symptoms', 'painScore'],
  properties: {
    symptoms: { type: 'string', minLength: 2 },
    painScore: { type: 'integer', minimum: 0, maximum: 10 },
    consent: { type: 'boolean' },
    region: { type: 'string', enum: ['neck', 'back'] }
  }
};

describe('generic form schema validation', () => {
  it('accepts a response without specialty-specific logic', () => {
    expect(validateFormResponse(schema, { symptoms: 'Tightness', painScore: 4, consent: true, region: 'back' })).toEqual([]);
  });

  it('returns stable field paths for required, range and enum errors', () => {
    expect(validateFormResponse(schema, { painScore: 11, region: 'knee' })).toEqual([
      { path: '$.symptoms', message: 'This field is required.' },
      { path: '$.painScore', message: 'Enter 10 or less.' },
      { path: '$.region', message: 'Select one of the allowed values.' }
    ]);
  });

  it('rejects non-object form definitions', () => {
    expect(() => parseFormSchema({ type: 'string' })).toThrow(/object with properties/);
  });
});
