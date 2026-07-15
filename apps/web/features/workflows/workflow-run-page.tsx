'use client';

import { demoWorkflowDetail, demoWorkflowDetails, demoWorkflowRuns } from './workflow-demo-data';
import { GenericWorkflowForm } from './generic-workflow-form';
import { StatusBadge } from './workflow-workspace-page';
import { isDemoSessionActive } from '@/lib/demo-auth';
import { orpc, queryClient } from '@/lib/orpc';
import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { cn } from '@repo/ui/lib/utils';
import { useMutation, useQuery } from '@tanstack/react-query';
import { AlertTriangle, ArrowLeft, Check, CheckCircle2, Circle, Clock3, FileText, Link2, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMemo, useState } from 'react';

export const WorkflowRunPage = () => {
  const params = useParams<{ runId: string }>();
  const runId = params.runId;
  const isDemo = isDemoSessionActive() || runId.startsWith('demo-');
  const demoRun = demoWorkflowRuns.find(run => run.id === runId) ?? demoWorkflowRuns[0]!;
  const workflowDetail = demoWorkflowDetails[runId] ?? demoWorkflowDetail;
  const demoDetailQuery = useQuery({
    queryKey: ['demo', 'workflow-run', runId],
    queryFn: async () => ({ run: demoRun, ...workflowDetail }),
    enabled: isDemo
  });
  const apiDetailQuery = useQuery(orpc.workflow.getById.queryOptions({
    input: { id: runId }, enabled: Boolean(runId) && !isDemo
  }));
  const detailQuery = isDemo ? demoDetailQuery : apiDetailQuery;
  const invalidateRunQueries = async () => {
    await queryClient.invalidateQueries(orpc.workflow.getById.queryOptions({ input: { id: runId } }));
    await queryClient.invalidateQueries(orpc.workflow.list.queryOptions({ input: { limit: 50, offset: 0 } }));
  };
  const transition = useMutation(orpc.workflow.transition.mutationOptions({ onSuccess: invalidateRunQueries }));
  const lifecycle = useMutation(orpc.workflow.lifecycle.mutationOptions({ onSuccess: invalidateRunQueries }));
  const [demoAdvanced, setDemoAdvanced] = useState(false);
  const [pendingReasonAction, setPendingReasonAction] = useState<'block' | 'cancel' | null>(null);
  const [reason, setReason] = useState('');
  const data = detailQuery.data as any;
  const run = data?.run;
  const patientContext = isDemo ? null : data?.patientContext;
  const currentStep = isDemo ? workflowDetail.steps.find(step => step.status === 'READY') : data?.currentStep;
  const action = isDemo ? workflowDetail.action : data?.availableActions?.[0];
  const steps = useMemo(() => isDemo ? workflowDetail.steps : (data?.steps ?? []).map((step: any) => ({
    key: step.stepKey, title: step.stepKey.replaceAll('_', ' '), status: step.status
  })), [data?.steps, isDemo, workflowDetail.steps]);
  const patientName = isDemo ? demoRun.patient : patientContext?.patient.displayName ?? 'Patient';
  const openTask = isDemo ? null : data?.tasks?.find((task: any) => ['OPEN', 'ASSIGNED', 'IN_PROGRESS'].includes(task.status));
  const owner = isDemo ? demoRun.owner : openTask?.assignedUserId ?? openTask?.assignedRole ?? 'Unassigned';
  const due = isDemo ? demoRun.dueLabel : openTask?.dueAt ? formatDate(openTask.dueAt) : 'No due date';
  const changes = isDemo ? workflowDetail.changes.map(change => ({
    key: `${change.label}:${change.text}`,
    label: change.label,
    text: change.text,
    source: change.source,
    requiresReview: false
  })) : (patientContext?.changes ?? []).map((change: any) => ({
    key: `${change.kind}:${change.sourceId ?? change.occurredAt}`,
    label: titleCase(change.kind),
    text: change.summary,
    source: `${titleCase(change.category)} · ${formatDate(change.occurredAt)}`,
    requiresReview: change.requiresReview
  }));
  const evidence = isDemo ? workflowDetail.evidence.map(item => ({ id: item, title: item, detail: '' })) :
    (patientContext?.evidence ?? []).map((item: any) => ({
      id: item.id,
      title: item.title,
      detail: item.summary || [item.fhirResourceType, item.fhirResourceId].filter(Boolean).join('/') || titleCase(item.type)
    }));
  const activity = isDemo ? workflowDetail.activity : (data?.transitions ?? []).map((item: any) =>
    `${titleCase(item.action)} · ${formatDate(item.occurredAt)}`
  ).reverse();

  if (detailQuery.isLoading) return <div className='p-8 text-sm text-muted-foreground'>Loading care thread…</div>;
  if (detailQuery.isError || !run) return <div className='mx-auto max-w-xl rounded-lg border border-red-200 bg-red-50 p-6'><AlertTriangle className='size-6 text-red-700' /><h1 className='mt-3 font-semibold'>Workflow unavailable</h1><p className='mt-1 text-sm text-red-900/70'>The workflow may have moved, or your clinic context no longer permits access.</p><Button asChild variant='outline' className='mt-4'><Link href='/workflows'>Return to workflows</Link></Button></div>;

  const completeAction = async () => {
    if (isDemo) { setDemoAdvanced(true); return; }
    if (!action) return;
    await transition.mutateAsync({ workflowRunId: run.id, action: action.action, expectedLockVersion: run.lockVersion,
      idempotencyKey: crypto.randomUUID(), facts: {} });
  };

  const runLifecycleAction = async (lifecycleAction: 'pause' | 'block' | 'resume' | 'cancel', actionReason?: string) => {
    await lifecycle.mutateAsync({ workflowRunId: run.id, action: lifecycleAction, expectedLockVersion: run.lockVersion,
      idempotencyKey: crypto.randomUUID(), reason: actionReason });
    setPendingReasonAction(null);
    setReason('');
  };

  const isTerminal = run.status === 'COMPLETED' || run.status === 'CANCELLED';
  const isPausedOrBlocked = run.status === 'WAITING' || run.status === 'BLOCKED';

  return <main className='mx-auto w-full max-w-[1480px] space-y-4 pb-12'>
    <header className='flex flex-col gap-4 border-b border-border pb-4 lg:flex-row lg:items-end lg:justify-between'>
      <div><Button asChild variant='ghost' size='sm' className='-ml-3 mb-2'><Link href='/workflows'><ArrowLeft />Back to workflow queue</Link></Button>
        <div className='flex flex-wrap items-center gap-2'><h1 className='text-2xl font-semibold tracking-tight'>{run.title}</h1><StatusBadge status={demoAdvanced ? 'COMPLETED' : run.status} /><Badge variant='outline'>Version {run.lockVersion}</Badge></div>
        <p className='mt-1 text-sm text-muted-foreground'>{patientName} · {isDemo ? demoRun.clinic : 'Active clinic context'}</p></div>
      <Button asChild variant='outline'><Link href='/dashboard'>Back to platform overview</Link></Button>
    </header>

    <section className='grid gap-4 xl:grid-cols-[250px_minmax(0,1fr)_320px]'>
      <aside className='rounded-xl border border-border bg-card p-4'>
        <div className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>Care thread</div>
        <ol className='relative mt-5 space-y-1 before:absolute before:bottom-4 before:left-[13px] before:top-4 before:w-px before:bg-border'>
          {steps.map((step: any, index: number) => { const done = step.status === 'COMPLETED' || (demoAdvanced && index <= 1); const active = !demoAdvanced && (step.status === 'READY' || step.key === run.currentStepKey);
            return <li key={`${step.key}-${index}`} className={cn('relative flex gap-3 rounded-lg px-1 py-3', active && 'bg-primary/5')} aria-current={active ? 'step' : undefined}>
              <span className={cn('relative z-10 grid size-7 shrink-0 place-items-center rounded-full border bg-card', done && 'border-green-600 bg-green-600 text-white', active && 'border-primary text-primary')}>{done ? <Check className='size-4' /> : active ? <span className='size-2 rounded-full bg-primary' /> : <Circle className='size-3 text-muted-foreground' />}</span>
              <div><div className={cn('text-sm font-medium capitalize', !done && !active && 'text-muted-foreground')}>{step.title}</div><div className='mt-0.5 text-xs text-muted-foreground'>{done ? 'Completed' : active ? 'Current step' : 'Not started'}</div></div>
            </li>; })}
        </ol>
      </aside>

      <div className='space-y-4'>
        <section className='rounded-xl border border-primary/25 bg-card p-5 shadow-[inset_3px_0_0_hsl(var(--primary))]'>
          <div className='flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between'><div><div className='text-xs font-semibold uppercase tracking-wide text-primary'>Current action</div><h2 className='mt-2 text-xl font-semibold'>{demoAdvanced ? 'Workflow completed' : currentStep?.title ?? run.currentStepKey}</h2><p className='mt-2 text-sm text-muted-foreground'>{demoAdvanced ? 'The clinical review was recorded. No further action is required in this demo.' : isDemo ? demoRun.nextAction : 'Review the evidence and complete the required step.'}</p></div>
            {!demoAdvanced && action ? <Button onClick={completeAction} disabled={transition.isPending}>{transition.isPending ? 'Saving…' : isDemo ? action.label : action.action.replaceAll('_', ' ')}</Button> : <Badge variant='green'><CheckCircle2 />Complete</Badge>}</div>
          {transition.isError ? <p role='alert' className='mt-4 text-sm text-red-700'>The workflow changed before this action was saved. Reload and review the current step.</p> : null}
          {!isDemo && !isTerminal ? <div className='mt-4 border-t border-border pt-4'>
            <div className='flex flex-wrap items-center gap-2'>
              {run.status === 'ACTIVE' ? <Button variant='outline' size='sm' disabled={lifecycle.isPending} onClick={() => runLifecycleAction('pause')}>Pause</Button> : null}
              {isPausedOrBlocked ? <Button variant='outline' size='sm' disabled={lifecycle.isPending} onClick={() => runLifecycleAction('resume')}>Resume</Button> : null}
              {run.status !== 'BLOCKED' ? <Button variant='outline' size='sm' disabled={lifecycle.isPending} onClick={() => { setPendingReasonAction('block'); setReason(''); }}>Block</Button> : null}
              <Button variant='outline' size='sm' className='text-red-700 hover:text-red-800' disabled={lifecycle.isPending} onClick={() => { setPendingReasonAction('cancel'); setReason(''); }}>Cancel workflow</Button>
            </div>
            {pendingReasonAction ? <form className='mt-3 flex flex-col gap-2 sm:flex-row sm:items-center' onSubmit={async (event) => { event.preventDefault(); if (reason.trim()) await runLifecycleAction(pendingReasonAction, reason.trim()); }}>
              <label className='sr-only' htmlFor='lifecycle-reason'>Reason to {pendingReasonAction} this workflow</label>
              <input id='lifecycle-reason' value={reason} onChange={(event) => setReason(event.target.value)} placeholder={`Reason to ${pendingReasonAction} this workflow (required)`} className='w-full rounded-md border border-border bg-background px-3 py-2 text-sm sm:max-w-md' />
              <div className='flex gap-2'>
                <Button type='submit' size='sm' disabled={!reason.trim() || lifecycle.isPending}>{lifecycle.isPending ? 'Saving…' : `Confirm ${pendingReasonAction}`}</Button>
                <Button type='button' size='sm' variant='ghost' onClick={() => setPendingReasonAction(null)}>Keep working</Button>
              </div>
            </form> : null}
            {lifecycle.isError ? <p role='alert' className='mt-3 text-sm text-red-700'>The workflow state changed before this action was saved. Reload and try again.</p> : null}
          </div> : null}
        </section>

        {!isDemo && currentStep?.type === 'FORM' ? <GenericWorkflowForm workflowRunId={run.id} /> : null}

        <section className='rounded-xl border border-border bg-card p-5'><div className='flex items-center gap-2'><Clock3 className='size-4 text-primary' /><h2 className='font-semibold'>Since the last signed encounter</h2></div>
          {isDemo ? <div className='mt-4 rounded-lg border border-border bg-muted/20 p-4'><div className='text-sm font-medium'>{workflowDetail.lastAppointment.date} · {workflowDetail.lastAppointment.reason}</div><div className='mt-1 text-xs text-muted-foreground'>{workflowDetail.lastAppointment.clinician}</div></div> : patientContext?.lastEncounter ?
            <div className='mt-4 rounded-lg border border-border bg-muted/20 p-4'><div className='text-sm font-medium'>{formatDate(patientContext.lastEncounter.occurredAt)} · {patientContext.lastEncounter.title}</div><div className='mt-1 text-xs text-muted-foreground'>{patientContext.lastEncounter.assessment || 'Signed clinical encounter'}</div></div> :
            <div className='mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900'>No signed encounter is available as a comparison anchor.</div>}
          <div className='mt-4 divide-y divide-border'>{changes.length ? changes.map((change: any) => <div key={change.key} className='grid gap-2 py-3 sm:grid-cols-[90px_1fr]'><Badge variant={change.label === 'New' ? 'blue' : 'outline'} className='h-fit w-fit'>{change.label}</Badge><div><p className='text-sm'>{change.text}</p><p className='mt-1 text-xs text-muted-foreground'>{change.source}{change.requiresReview ? ' · Review required' : ''}</p></div></div>) : <p className='py-4 text-sm text-muted-foreground'>No approved changes were found after the comparison anchor.</p>}</div>
          {!isDemo && patientContext?.missingInformation?.length ? <div className='mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900'>{patientContext.missingInformation.join(' ')}</div> : null}
          <p className='mt-3 text-xs text-muted-foreground'>Recorded facts and changes are shown separately from clinical suggestions. Open the source before making a decision.</p>
        </section>
      </div>

      <aside className='space-y-4'>
        <Panel icon={UserRound} title='Ownership'><Row label='Patient' value={patientName} /><Row label='Owner' value={owner} /><Row label='Due' value={due} /></Panel>
        <Panel icon={Link2} title='Evidence'>{evidence.length ? evidence.map((item: any) => <div key={item.id} className='flex gap-2 rounded-md border border-border p-2 text-sm'><FileText className='mt-0.5 size-4 shrink-0 text-primary' /><span><span className='block font-medium'>{item.title}</span>{item.detail ? <span className='mt-0.5 block text-xs text-muted-foreground'>{item.detail}</span> : null}</span></div>) : <p className='text-sm text-muted-foreground'>No evidence has been linked since the comparison anchor.</p>}</Panel>
        <Panel icon={Clock3} title='Activity'>{activity.length ? activity.map((item: string, index: number) => <div key={`${item}:${index}`} className='border-l border-border py-1 pl-3 text-sm text-muted-foreground'>{item}</div>) : <p className='text-sm text-muted-foreground'>No workflow activity recorded.</p>}</Panel>
      </aside>
    </section>
  </main>;
};

const Panel = ({ icon: Icon, title, children }: { icon: typeof UserRound; title: string; children: React.ReactNode }) => <section className='rounded-xl border border-border bg-card p-4'><div className='flex items-center gap-2 font-semibold'><Icon className='size-4 text-primary' />{title}</div><div className='mt-4 space-y-2'>{children}</div></section>;
const Row = ({ label, value }: { label: string; value: string }) => <div className='flex items-start justify-between gap-3 text-sm'><span className='text-muted-foreground'>{label}</span><span className='text-right font-medium'>{value}</span></div>;
const formatDate = (value: string) => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
const titleCase = (value: string) => value.toLowerCase().replaceAll('_', ' ').replace(/\b\w/g, letter => letter.toUpperCase());
