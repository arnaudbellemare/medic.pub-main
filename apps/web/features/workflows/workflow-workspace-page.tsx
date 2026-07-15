'use client';

import { demoWorkflowRuns, type WorkflowQueueItem } from './workflow-demo-data';
import { isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { Input } from '@repo/ui/components/input';
import { cn } from '@repo/ui/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ArrowLeft, CheckCircle2, Clock3, Search, Stethoscope, Workflow } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

type QueueView = 'mine' | 'due' | 'waiting' | 'blocked' | 'unassigned' | 'all';
const views: Array<{ key: QueueView; label: string }> = [
  { key: 'mine', label: 'Mine' }, { key: 'due', label: 'Due today' }, { key: 'waiting', label: 'Waiting' },
  { key: 'blocked', label: 'Blocked' }, { key: 'unassigned', label: 'Unassigned' }, { key: 'all', label: 'All workflows' }
];

export const WorkflowWorkspacePage = () => {
  const isDemo = isDemoSessionActive();
  const [view, setView] = useState<QueueView>('mine');
  const [query, setQuery] = useState('');
  const demoRunsQuery = useQuery({
    queryKey: ['demo', 'workflow-runs'], queryFn: async () => demoWorkflowRuns, enabled: isDemo
  });
  const apiRunsQuery = useQuery(orpc.workflow.list.queryOptions({
    input: { limit: 50, offset: 0, view, query: query.trim() || undefined }, enabled: !isDemo
  }));
  const runsQuery = isDemo ? demoRunsQuery : apiRunsQuery;
  const runs = useMemo<WorkflowQueueItem[]>(() => {
    if (isDemo) return (runsQuery.data ?? []) as WorkflowQueueItem[];
    return ((runsQuery.data ?? []) as Array<any>).map((run) => {
      const dueAt = run.currentTask?.dueAt ? new Date(run.currentTask.dueAt) : null;
      const dueLabel = dueAt
        ? dueAt.getTime() < Date.now()
          ? `Overdue · ${dueAt.toLocaleDateString()}`
          : `Due ${dueAt.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`
        : 'No due date';
      return {
        id: String(run.id),
        title: String(run.title),
        patient: `${run.patient.firstName} ${run.patient.lastName}`,
        specialty: run.specialty?.displayName ?? 'General clinical workflow',
        clinic: 'Active clinic context',
        currentStep: String(run.currentStepKey).replaceAll('_', ' '),
        nextAction: run.currentTask?.title ?? 'Open workflow to review the next action',
        owner: run.currentTask?.assignedUserId
          ? 'Assigned clinician'
          : run.currentTask?.assignedRole
            ? `Unassigned · ${String(run.currentTask.assignedRole).toLowerCase()}`
            : 'Unassigned',
        status: run.status as WorkflowQueueItem['status'],
        priority: run.priority as WorkflowQueueItem['priority'],
        dueLabel,
        updatedLabel: new Date(run.updatedAt ?? run.startedAt).toLocaleString(),
        lockVersion: Number(run.lockVersion)
      };
    });
  }, [isDemo, runsQuery.data]);
  const visible = runs.filter((run) => {
    const text = `${run.patient} ${run.title} ${run.specialty} ${run.currentStep}`.toLowerCase();
    const matchesSearch = text.includes(query.trim().toLowerCase());
    const matchesView = !isDemo || view === 'all' || view === 'mine' ||
      (view === 'due' && run.dueLabel.toLowerCase().includes('today')) ||
      (view === 'waiting' && run.status === 'WAITING') || (view === 'blocked' && run.status === 'BLOCKED') ||
      (view === 'unassigned' && run.owner.toLowerCase().includes('unassigned'));
    return matchesSearch && matchesView;
  });

  return <main className='mx-auto w-full max-w-[1440px] space-y-5 pb-12'>
    <header className='flex flex-col gap-4 border-b border-border pb-5 lg:flex-row lg:items-end lg:justify-between'>
      <div><Button asChild variant='ghost' size='sm' className='-ml-3 mb-2'><Link href='/dashboard'><ArrowLeft />Back to platform</Link></Button>
        <div className='flex items-center gap-3'><span className='grid size-10 place-items-center rounded-lg border border-primary/20 bg-primary/10 text-primary'><Workflow /></span>
          <div><h1 className='text-3xl font-semibold tracking-tight'>Workflow workspace</h1><p className='mt-1 text-sm text-muted-foreground'>Follow every patient handoff, owner, blocker, and next action.</p></div>
        </div></div>
      <div className='flex flex-wrap gap-2'><Badge variant='outline'>Medic.pub Heart Clinic</Badge><Badge variant='secondary'>All specialties</Badge></div>
    </header>

    <section className='grid gap-3 sm:grid-cols-3' aria-label='Workflow summary'>
      <Summary label='Active work' value={runs.filter(r => r.status === 'ACTIVE').length} icon={Stethoscope} />
      <Summary label='Waiting' value={runs.filter(r => r.status === 'WAITING').length} icon={Clock3} tone='amber' />
      <Summary label='Blocked' value={runs.filter(r => r.status === 'BLOCKED').length} icon={AlertTriangle} tone='red' />
    </section>

    <section className='grid min-h-[620px] overflow-hidden rounded-xl border border-border bg-card lg:grid-cols-[220px_minmax(0,1fr)]'>
      <aside className='border-b border-border bg-muted/20 p-4 lg:border-b-0 lg:border-r'>
        <div className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>My work</div>
        <nav className='mt-3 grid gap-1' aria-label='Workflow views'>{views.map(item => <button key={item.key} type='button' aria-pressed={view === item.key}
          onClick={() => setView(item.key)} className={cn('flex min-h-10 items-center justify-between rounded-md px-3 text-left text-sm hover:bg-muted', view === item.key && 'bg-primary/10 font-medium text-primary')}>
          <span>{item.label}</span><span className='tabular-nums text-muted-foreground'>{item.key === 'all' ? runs.length : ''}</span></button>)}</nav>
        <div className='mt-6 border-t border-border pt-4'><label htmlFor='workflow-search' className='text-xs font-semibold text-muted-foreground'>Search</label>
          <div className='relative mt-2'><Search className='absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground' /><Input id='workflow-search' value={query} onChange={e => setQuery(e.target.value)} placeholder='Patient or workflow' className='pl-9' /></div></div>
      </aside>
      <div className='min-w-0'><div className='flex items-center justify-between border-b border-border px-5 py-4'><div><h2 className='font-semibold'>Care queue</h2><p className='text-sm text-muted-foreground'>Ordered by clinical priority and due time.</p></div><Badge variant='outline'>{visible.length} visible</Badge></div>
        {runsQuery.isLoading ? <div className='p-8 text-sm text-muted-foreground'>Loading workflow queue…</div> : runsQuery.isError ? <div className='p-8'><AlertTriangle className='size-6 text-red-600' /><h3 className='mt-3 font-medium'>Workflow queue unavailable</h3><p className='mt-1 text-sm text-muted-foreground'>Refresh the page or return to the platform.</p></div> : visible.length === 0 ? <div className='grid min-h-80 place-items-center p-8 text-center'><div><CheckCircle2 className='mx-auto size-8 text-green-600' /><h3 className='mt-3 font-medium'>Nothing needs attention in this view.</h3><p className='mt-1 text-sm text-muted-foreground'>Try another queue or clear the search.</p></div></div> :
          <div className='divide-y divide-border'>{visible.map(run => <Link key={run.id} href={`/workflows/${run.id}`} className='grid gap-3 px-5 py-4 transition-colors hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring md:grid-cols-[minmax(0,1fr)_180px_150px]'>
            <div className='min-w-0'><div className='flex flex-wrap items-center gap-2'><span className='font-medium'>{run.patient}</span><StatusBadge status={run.status} /><PriorityBadge priority={run.priority} /></div><div className='mt-1 text-sm text-muted-foreground'>{run.title} · {run.specialty}</div><div className='mt-3 text-sm'><span className='font-medium'>Next:</span> {run.nextAction}</div></div>
            <div><div className='text-xs text-muted-foreground'>Current step</div><div className='mt-1 text-sm font-medium'>{run.currentStep}</div><div className='mt-1 text-xs text-muted-foreground'>{run.owner}</div></div>
            <div className='md:text-right'><div className={cn('text-sm font-medium', run.status === 'BLOCKED' && 'text-red-700')}>{run.dueLabel}</div><div className='mt-1 text-xs text-muted-foreground'>{run.updatedLabel}</div></div>
          </Link>)}</div>}
      </div>
    </section>
  </main>;
};

const Summary = ({ label, value, icon: Icon, tone }: { label: string; value: number; icon: typeof Stethoscope; tone?: 'amber' | 'red' }) => <div className='flex items-center gap-3 rounded-lg border border-border bg-card p-4'><Icon className={cn('size-5 text-primary', tone === 'amber' && 'text-amber-600', tone === 'red' && 'text-red-600')} /><div><div className='text-2xl font-semibold tabular-nums'>{value}</div><div className='text-xs text-muted-foreground'>{label}</div></div></div>;
export const StatusBadge = ({ status }: { status: WorkflowQueueItem['status'] }) => <Badge variant={status === 'COMPLETED' ? 'green' : status === 'WAITING' ? 'yellow' : status === 'BLOCKED' ? 'red' : 'default'}>{status.toLowerCase()}</Badge>;
const PriorityBadge = ({ priority }: { priority: WorkflowQueueItem['priority'] }) => priority === 'LOW' ? null : <Badge variant={priority === 'URGENT' ? 'red' : priority === 'HIGH' ? 'yellow' : 'outline'}>{priority.toLowerCase()}</Badge>;
