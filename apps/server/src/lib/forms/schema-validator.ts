export type FormValidationIssue = { path: string; message: string };

type JsonSchema = {
  type?: 'object' | 'array' | 'string' | 'number' | 'integer' | 'boolean';
  title?: string;
  properties?: Record<string, JsonSchema>;
  required?: string[];
  items?: JsonSchema;
  enum?: unknown[];
  minLength?: number;
  maxLength?: number;
  minimum?: number;
  maximum?: number;
  minItems?: number;
  maxItems?: number;
  pattern?: string;
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const parseFormSchema = (schema: unknown): JsonSchema => {
  if (!isObject(schema) || schema.type !== 'object' || !isObject(schema.properties)) {
    throw new Error('Form schemas must define an object with properties.');
  }
  return schema as JsonSchema;
};

export const validateFormResponse = (schemaInput: unknown, response: unknown): FormValidationIssue[] => {
  const schema = parseFormSchema(schemaInput);
  const issues: FormValidationIssue[] = [];
  validateValue(schema, response, '$', issues, true);
  return issues;
};

const validateValue = (
  schema: JsonSchema,
  value: unknown,
  path: string,
  issues: FormValidationIssue[],
  present: boolean
) => {
  if (!present) return;
  if (schema.enum && !schema.enum.some((candidate) => Object.is(candidate, value))) {
    issues.push({ path, message: 'Select one of the allowed values.' });
    return;
  }

  if (schema.type === 'object') {
    if (!isObject(value)) {
      issues.push({ path, message: 'Enter a valid group of fields.' });
      return;
    }
    for (const requiredKey of schema.required ?? []) {
      const requiredValue = value[requiredKey];
      if (requiredValue === undefined || requiredValue === null || requiredValue === '') {
        issues.push({ path: `${path}.${requiredKey}`, message: 'This field is required.' });
      }
    }
    for (const [key, propertySchema] of Object.entries(schema.properties ?? {})) {
      validateValue(propertySchema, value[key], `${path}.${key}`, issues, key in value);
    }
    return;
  }

  if (schema.type === 'array') {
    if (!Array.isArray(value)) {
      issues.push({ path, message: 'Enter a valid list.' });
      return;
    }
    if (schema.minItems !== undefined && value.length < schema.minItems) issues.push({ path, message: `Add at least ${schema.minItems} item(s).` });
    if (schema.maxItems !== undefined && value.length > schema.maxItems) issues.push({ path, message: `Use no more than ${schema.maxItems} item(s).` });
    if (schema.items) value.forEach((item, index) => validateValue(schema.items!, item, `${path}.${index}`, issues, true));
    return;
  }

  if (schema.type === 'string') {
    if (typeof value !== 'string') {
      issues.push({ path, message: 'Enter text.' });
      return;
    }
    if (schema.minLength !== undefined && value.length < schema.minLength) issues.push({ path, message: `Enter at least ${schema.minLength} character(s).` });
    if (schema.maxLength !== undefined && value.length > schema.maxLength) issues.push({ path, message: `Enter no more than ${schema.maxLength} character(s).` });
    if (schema.pattern) {
      try {
        if (!new RegExp(schema.pattern).test(value)) issues.push({ path, message: 'Enter a value in the required format.' });
      } catch {
        issues.push({ path, message: 'The form definition contains an invalid pattern.' });
      }
    }
    return;
  }

  if (schema.type === 'boolean' && typeof value !== 'boolean') issues.push({ path, message: 'Choose yes or no.' });
  if ((schema.type === 'number' || schema.type === 'integer') && typeof value !== 'number') {
    issues.push({ path, message: 'Enter a number.' });
    return;
  }
  if (schema.type === 'integer' && typeof value === 'number' && !Number.isInteger(value)) issues.push({ path, message: 'Enter a whole number.' });
  if (typeof value === 'number' && schema.minimum !== undefined && value < schema.minimum) issues.push({ path, message: `Enter ${schema.minimum} or more.` });
  if (typeof value === 'number' && schema.maximum !== undefined && value > schema.maximum) issues.push({ path, message: `Enter ${schema.maximum} or less.` });
};
