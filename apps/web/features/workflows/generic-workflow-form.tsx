'use client';

import { orpc, queryClient } from '@/lib/orpc';
import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { useMutation, useQuery } from '@tanstack/react-query';
import { CheckCircle2, FileCheck2, Save } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

type FieldSchema = {
  type?: 'string' | 'number' | 'integer' | 'boolean' | 'array';
  title?: string;
  description?: string;
  enum?: Array<string | number>;
  enumNames?: string[];
  minimum?: number;
  maximum?: number;
  items?: FieldSchema;
};

type ObjectSchema = {
  properties?: Record<string, FieldSchema>;
  required?: string[];
};

export const GenericWorkflowForm = ({ workflowRunId }: { workflowRunId: string }) => {
  const query = useQuery(orpc.form.getForCurrentStep.queryOptions({ input: { workflowRunId } }));
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [message, setMessage] = useState<string | null>(null);
  const data = query.data as any;
  const definition = data?.definition;
  const schema = (definition?.schema ?? {}) as ObjectSchema;
  const uiSchema = (definition?.uiSchema ?? {}) as Record<string, any>;
  const fields = useMemo(() => {
    const entries = Object.entries(schema.properties ?? {});
    const order = Array.isArray(uiSchema.order) ? uiSchema.order as string[] : [];
    return entries.sort(([a], [b]) => {
      const aIndex = order.indexOf(a); const bIndex = order.indexOf(b);
      return (aIndex < 0 ? Number.MAX_SAFE_INTEGER : aIndex) - (bIndex < 0 ? Number.MAX_SAFE_INTEGER : bIndex);
    });
  }, [schema.properties, uiSchema.order]);

  useEffect(() => {
    if (data?.response?.response) setValues(data.response.response as Record<string, unknown>);
  }, [data?.response?.id, data?.response?.updatedAt]);

  const refresh = async () => {
    await queryClient.invalidateQueries(orpc.form.getForCurrentStep.queryOptions({ input: { workflowRunId } }));
    setMessage(null);
  };
  const draft = useMutation(orpc.form.saveDraft.mutationOptions({ onSuccess: async () => { await refresh(); setMessage('Draft saved.'); } }));
  const complete = useMutation(orpc.form.complete.mutationOptions({ onSuccess: async () => { await refresh(); setMessage('Form completed and validated.'); } }));
  const sign = useMutation(orpc.form.sign.mutationOptions({ onSuccess: async () => { await refresh(); setMessage('Form signed. Signed content is now immutable.'); } }));
  const pending = draft.isPending || complete.isPending || sign.isPending;
  const error = draft.error ?? complete.error ?? sign.error;

  if (query.isLoading) return <section className='rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground'>Loading required form…</section>;
  if (query.isError || !definition) return <section className='rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800'>The required form definition is unavailable.</section>;

  const status = data.response?.status ?? 'DRAFT';
  const finalized = ['SIGNED', 'AMENDED', 'SUPERSEDED'].includes(status);
  const editable = data.canEdit && !finalized;

  return <section className='rounded-xl border border-primary/25 bg-card p-5'>
    <div className='flex flex-wrap items-start justify-between gap-3'>
      <div><div className='text-xs font-semibold uppercase tracking-wide text-primary'>Required form</div><h2 className='mt-1 text-lg font-semibold'>{definition.title}</h2>{definition.description ? <p className='mt-1 text-sm text-muted-foreground'>{definition.description}</p> : null}</div>
      <Badge variant={finalized ? 'green' : 'outline'}>{titleCase(status)}</Badge>
    </div>
    <div className='mt-5 grid gap-4 sm:grid-cols-2'>
      {fields.map(([key, field]) => <FormField key={key} name={key} schema={field} ui={uiSchema[key]} required={schema.required?.includes(key) ?? false} value={values[key]} disabled={!editable} onChange={(value) => setValues(current => ({ ...current, [key]: value }))} />)}
    </div>
    {fields.length === 0 ? <p className='mt-4 text-sm text-amber-800'>This published form has no renderable fields.</p> : null}
    {error ? <p role='alert' className='mt-4 text-sm text-red-700'>{error.message || 'The form could not be saved.'}</p> : null}
    {message ? <p role='status' className='mt-4 text-sm text-green-700'>{message}</p> : null}
    <div className='mt-5 flex flex-wrap gap-2 border-t border-border pt-4'>
      {editable ? <Button variant='outline' disabled={pending} onClick={() => draft.mutate({ workflowRunId, response: values })}><Save />Save draft</Button> : null}
      {editable ? <Button disabled={pending} onClick={() => complete.mutate({ workflowRunId, response: values })}><FileCheck2 />Complete and validate</Button> : null}
      {data.canSign && status === 'COMPLETED' ? <Button disabled={pending} onClick={() => sign.mutate({ workflowRunId, attestation: true })}><CheckCircle2 />Sign and lock</Button> : null}
    </div>
  </section>;
};

const FormField = ({ name, schema, ui, required, value, disabled, onChange }: {
  name: string; schema: FieldSchema; ui?: Record<string, unknown>; required: boolean; value: unknown; disabled: boolean; onChange: (value: unknown) => void;
}) => {
  const id = `workflow-form-${name}`;
  const label = schema.title ?? titleCase(name);
  const className = 'mt-1.5 w-full rounded-md border border-border bg-background px-3 py-2 text-sm disabled:bg-muted';
  const widget = typeof ui?.widget === 'string' ? ui.widget : undefined;
  return <label htmlFor={id} className={widget === 'textarea' ? 'sm:col-span-2' : ''}>
    <span className='text-sm font-medium'>{label}{required ? <span className='text-red-600'> *</span> : null}</span>
    {schema.description ? <span className='mt-0.5 block text-xs text-muted-foreground'>{schema.description}</span> : null}
    {schema.enum ? <select id={id} className={className} disabled={disabled} required={required} value={value === undefined ? '' : String(value)} onChange={(event) => onChange(coerceEnum(event.target.value, schema.enum!))}><option value=''>Select…</option>{schema.enum.map((option, index) => <option key={String(option)} value={String(option)}>{schema.enumNames?.[index] ?? String(option)}</option>)}</select> :
      schema.type === 'boolean' ? <select id={id} className={className} disabled={disabled} required={required} value={value === undefined ? '' : String(value)} onChange={(event) => onChange(event.target.value === '' ? undefined : event.target.value === 'true')}><option value=''>Select…</option><option value='true'>Yes</option><option value='false'>No</option></select> :
      schema.type === 'array' ? <input id={id} className={className} disabled={disabled} value={Array.isArray(value) ? value.join(', ') : ''} placeholder='Separate values with commas' onChange={(event) => onChange(event.target.value.split(',').map(item => item.trim()).filter(Boolean))} /> :
      widget === 'textarea' ? <textarea id={id} className={`${className} min-h-28`} disabled={disabled} required={required} value={typeof value === 'string' ? value : ''} onChange={(event) => onChange(event.target.value)} /> :
      <input id={id} className={className} disabled={disabled} required={required} type={schema.type === 'number' || schema.type === 'integer' ? 'number' : widget === 'date' ? 'date' : 'text'} min={schema.minimum} max={schema.maximum} step={schema.type === 'integer' ? 1 : undefined} value={typeof value === 'string' || typeof value === 'number' ? value : ''} onChange={(event) => onChange(schema.type === 'number' || schema.type === 'integer' ? (event.target.value === '' ? undefined : Number(event.target.value)) : event.target.value)} />}
  </label>;
};

const coerceEnum = (value: string, options: Array<string | number>) => options.find(option => String(option) === value) ?? value;
const titleCase = (value: string) => value.toLowerCase().replaceAll('_', ' ').replace(/\b\w/g, letter => letter.toUpperCase());
