'use client';

import { isDemoSessionActive } from '@/lib/demo-auth';
import { orpc, queryClient } from '@/lib/orpc';
import { cn } from '@repo/ui/lib/utils';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Building2, Loader2, MapPin } from 'lucide-react';
import { useMemo } from 'react';

const optionValue = (organizationId: string, clinicId: string, locationId?: string | null) =>
  `${organizationId}|${clinicId}|${locationId ?? ''}`;

export const ClinicContextSelector = ({ compact = false }: { compact?: boolean }) => {
  const isDemo = isDemoSessionActive();
  const contextsQuery = useQuery(
    orpc.clinicContext.list.queryOptions({ enabled: !isDemo })
  );
  const selectContext = useMutation(
    orpc.clinicContext.select.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries();
      }
    })
  );
  const options = useMemo(
    () =>
      (contextsQuery.data?.contexts ?? []).flatMap((context) => [
        {
          value: optionValue(context.organizationId, context.clinicId),
          label: context.clinicName,
          detail: context.organizationName,
          organizationId: context.organizationId,
          clinicId: context.clinicId,
          locationId: null as string | null
        },
        ...context.locations.map((location) => ({
          value: optionValue(context.organizationId, context.clinicId, location.id),
          label: `${context.clinicName} — ${location.name}`,
          detail: context.organizationName,
          organizationId: context.organizationId,
          clinicId: context.clinicId,
          locationId: location.id
        }))
      ]),
    [contextsQuery.data?.contexts]
  );

  if (isDemo) {
    return compact ? (
      <span title='Medic.pub Demo Clinic' className='grid size-9 place-items-center rounded-md border border-sidebar-border bg-background text-primary'><Building2 className='size-4' /></span>
    ) : (
      <div className='rounded-md border border-sidebar-border bg-background px-3 py-2'>
        <div className='flex items-center gap-2 text-xs font-semibold'><Building2 className='size-4 text-primary' />Medic.pub Demo Clinic</div>
        <div className='mt-0.5 text-[11px] text-muted-foreground'>Demo organization · all locations</div>
      </div>
    );
  }

  if (contextsQuery.isLoading) {
    return <div className={cn('flex items-center gap-2 text-xs text-muted-foreground', compact && 'justify-center')}><Loader2 className='size-4 animate-spin' />{compact ? null : 'Loading clinic context…'}</div>;
  }
  if (contextsQuery.isError || options.length === 0) {
    return compact ? null : <div className='rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900'>No assigned clinic context</div>;
  }

  const current = contextsQuery.data?.current;
  const selectedValue = current
    ? optionValue(current.organizationId, current.clinicId, current.locationId)
    : options[0]!.value;

  if (compact) {
    return <span title={current?.clinicName ?? 'Clinic context'} className='grid size-9 place-items-center rounded-md border border-sidebar-border bg-background text-primary'><Building2 className='size-4' /></span>;
  }

  return (
    <label className='block'>
      <span className='mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground'><MapPin className='size-3.5' />Working context</span>
      <select
        aria-label='Active clinic and location'
        value={selectedValue}
        disabled={selectContext.isPending}
        onChange={(event) => {
          const selected = options.find((option) => option.value === event.target.value);
          if (!selected) return;
          selectContext.mutate({
            organizationId: selected.organizationId,
            clinicId: selected.clinicId,
            locationId: selected.locationId
          });
        }}
        className='min-h-10 w-full rounded-md border border-sidebar-border bg-background px-3 text-sm font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring disabled:opacity-60'
      >
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      <div className='mt-1 truncate text-[11px] text-muted-foreground'>{current?.organizationName}{selectContext.isPending ? ' · switching…' : ''}</div>
    </label>
  );
};
