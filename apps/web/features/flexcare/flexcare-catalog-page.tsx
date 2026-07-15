'use client';

import { demoFlexCareCatalog } from '@/features/workflows/workflow-demo-data';
import { isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { Input } from '@repo/ui/components/input';
import { cn } from '@repo/ui/lib/utils';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ClipboardCheck,
  FileStack,
  HeartPulse,
  MapPin,
  Network,
  Search,
  ShieldCheck,
  Stethoscope,
  Workflow
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

type CatalogWorkflow = (typeof demoFlexCareCatalog.workflows)[number];

const specialtyIcons: Record<string, LucideIcon> = {
  cardiology: HeartPulse,
  nephrology: Activity,
  chiropractic: Stethoscope,
  osteopathy: Stethoscope
};

export const FlexCareCatalogPage = () => {
  const isDemo = isDemoSessionActive();
  const [specialty, setSpecialty] = useState('All');
  const [locationId, setLocationId] = useState<string | undefined>();
  const [query, setQuery] = useState('');

  const demoCatalogQuery = useQuery({
    queryKey: ['demo', 'flexcare-catalog', locationId ?? 'all'],
    queryFn: async () => demoFlexCareCatalog,
    enabled: isDemo
  });
  const apiCatalogQuery = useQuery(
    orpc.capability.flexCareCatalog.queryOptions({
      input: locationId ? { locationId } : {},
      enabled: !isDemo
    })
  );
  const catalogQuery = isDemo ? demoCatalogQuery : apiCatalogQuery;
  const catalog = catalogQuery.data;
  const authorizedWorkflows = (catalog?.workflows ?? []) as CatalogWorkflow[];
  const specialties = useMemo(
    () => ['All', ...new Set(authorizedWorkflows.map((workflow) => workflow.specialty.displayName))],
    [authorizedWorkflows]
  );
  const visible = useMemo(
    () =>
      authorizedWorkflows.filter(
        (workflow) =>
          (specialty === 'All' || workflow.specialty.displayName === specialty) &&
          `${workflow.title} ${workflow.description} ${workflow.specialty.displayName}`
            .toLowerCase()
            .includes(query.trim().toLowerCase())
      ),
    [authorizedWorkflows, query, specialty]
  );

  return (
    <main className='mx-auto w-full max-w-[1420px] space-y-5 pb-12'>
      <header className='flex flex-col gap-4 border-b border-border pb-5 lg:flex-row lg:items-end lg:justify-between'>
        <div>
          <Button asChild variant='ghost' size='sm' className='-ml-3 mb-2'>
            <Link href='/dashboard'><ArrowLeft />Back to platform</Link>
          </Button>
          <div className='flex items-center gap-3'>
            <span className='grid size-10 place-items-center rounded-lg border border-primary/20 bg-primary/10 text-primary'><Network /></span>
            <div>
              <div className='flex items-center gap-2'><h1 className='text-3xl font-semibold tracking-tight'>FlexCare</h1><Badge>Module fabric</Badge></div>
              <p className='mt-1 text-sm text-muted-foreground'>Only active workflows installed for this clinic and permitted for your assignment appear here.</p>
            </div>
          </div>
        </div>
        <Button asChild><Link href='/workflows'>Open care queue<ArrowRight /></Link></Button>
      </header>

      <section className='grid gap-3 md:grid-cols-3' aria-label='FlexCare operating model'>
        <Principle icon={FileStack} title='One patient record' detail='Modules add focused forms and workflows without creating a patient silo.' />
        <Principle icon={Workflow} title='One workflow runtime' detail='Every protocol uses versioned steps, owners, deadlines, and review.' />
        <Principle icon={ShieldCheck} title='One policy boundary' detail='Clinic, specialty, location, assignment, and module state determine availability.' />
      </section>

      <section className='grid overflow-hidden rounded-xl border border-border bg-card lg:grid-cols-[250px_minmax(0,1fr)]'>
        <aside className='border-b border-border bg-muted/20 p-5 lg:border-b-0 lg:border-r'>
          <div className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>Clinic location</div>
          <nav className='mt-3 grid gap-1' aria-label='Clinic location filters'>
            <FilterButton active={!locationId} onClick={() => setLocationId(undefined)} label='All assigned locations' />
            {(catalog?.locations ?? []).map((location) => (
              <FilterButton key={location.id} active={locationId === location.id} onClick={() => setLocationId(location.id)} label={location.name} icon={MapPin} />
            ))}
          </nav>

          <div className='mt-6 border-t border-border pt-4'>
            <div className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>Installed specialties</div>
            <nav className='mt-3 grid gap-1' aria-label='Specialty filters'>
              {specialties.map((item) => <FilterButton key={item} active={specialty === item} onClick={() => setSpecialty(item)} label={item} />)}
            </nav>
          </div>

          <div className='mt-6 border-t border-border pt-4'>
            <label htmlFor='flexcare-search' className='text-xs font-semibold text-muted-foreground'>Find a protocol</label>
            <div className='relative mt-2'><Search className='absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground' /><Input id='flexcare-search' value={query} onChange={(event) => setQuery(event.target.value)} placeholder='Protocol or specialty' className='pl-9' /></div>
          </div>
        </aside>

        <div className='min-w-0 p-5 md:p-6'>
          <div className='flex items-end justify-between gap-4'>
            <div><h2 className='text-xl font-semibold'>Installed workflow catalog</h2><p className='mt-1 text-sm text-muted-foreground'>Published clinic versions only; disabled modules and unassigned specialties are excluded.</p></div>
            <Badge variant='outline'>{visible.length} available</Badge>
          </div>

          {catalogQuery.isLoading ? (
            <div className='mt-8 rounded-lg border border-dashed border-border p-8 text-sm text-muted-foreground'>Loading authorized clinic workflows…</div>
          ) : catalogQuery.isError ? (
            <div className='mt-8 rounded-lg border border-red-200 bg-red-50 p-6'><AlertTriangle className='size-5 text-red-700' /><h3 className='mt-3 font-medium text-red-900'>Workflow catalog unavailable</h3><p className='mt-1 text-sm text-red-900/70'>Your clinic context or assignment may have changed. Reload before continuing.</p></div>
          ) : visible.length === 0 ? (
            <div className='mt-8 rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground'>No active installed workflow matches this location, specialty assignment, and search.</div>
          ) : (
            <div className='mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3'>
              {visible.map((protocol) => <ProtocolCard key={protocol.workflowDefinitionVersionId} protocol={protocol} />)}
            </div>
          )}
        </div>
      </section>

      <section className='rounded-xl border border-border bg-card p-5 md:p-6'>
        <div className='flex items-center gap-2'><ClipboardCheck className='size-5 text-primary' /><h2 className='font-semibold'>Authorization source</h2></div>
        <p className='mt-1 text-sm text-muted-foreground'>This catalog is computed by the server from active module installations, enabled workflow versions, practitioner specialty assignments, and clinic locations.</p>
      </section>
    </main>
  );
};

const ProtocolCard = ({ protocol }: { protocol: CatalogWorkflow }) => {
  const Icon = specialtyIcons[protocol.specialty.key] ?? Workflow;
  const href = `/workflows?definitionVersionId=${encodeURIComponent(protocol.workflowDefinitionVersionId)}`;
  return (
    <article className='flex min-h-60 flex-col rounded-xl border border-border p-4 transition-colors hover:border-primary/40'>
      <div className='flex items-start justify-between gap-3'><span className='grid size-10 place-items-center rounded-lg bg-primary/10 text-primary'><Icon className='size-5' /></span><Badge variant='secondary'>{protocol.stepCount} steps</Badge></div>
      <h3 className='mt-4 font-semibold'>{protocol.title}</h3>
      <p className='mt-1 text-sm text-muted-foreground'>{protocol.specialty.displayName}</p>
      {protocol.description ? <p className='mt-3 line-clamp-2 text-sm text-muted-foreground'>{protocol.description}</p> : null}
      <div className='mt-auto flex items-center justify-between gap-3 pt-5 text-xs text-muted-foreground'><span>Workflow v{protocol.workflowVersion}</span><span>Pack v{protocol.moduleVersion}</span></div>
      <Button asChild size='sm' className='mt-3 w-full'><Link href={href}>Open care queue<ArrowRight /></Link></Button>
    </article>
  );
};

const FilterButton = ({ active, onClick, label, icon: Icon }: { active: boolean; onClick: () => void; label: string; icon?: LucideIcon }) => (
  <button type='button' aria-pressed={active} onClick={onClick} className={cn('flex min-h-10 items-center gap-2 rounded-md px-3 text-left text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', active && 'bg-primary/10 font-medium text-primary')}>
    {Icon ? <Icon className='size-4 shrink-0' /> : null}<span className='truncate'>{label}</span>
  </button>
);

const Principle = ({ icon: Icon, title, detail }: { icon: LucideIcon; title: string; detail: string }) => <div className='rounded-lg border border-border bg-card p-4'><Icon className='size-5 text-primary' /><h2 className='mt-3 font-semibold'>{title}</h2><p className='mt-1 text-sm leading-5 text-muted-foreground'>{detail}</p></div>;
