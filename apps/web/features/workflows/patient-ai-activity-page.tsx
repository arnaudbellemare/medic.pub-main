'use client';

import { useAiActivity } from '../review-item/use-ai-activity';
import { MedicMetric, MedicPanel, MedicStatusBadge, MedicWorklistRow } from '@/components/medic-design-system';
import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { H2 } from '@repo/ui/components/typography';
import { format } from 'date-fns';
import { Activity, CheckCircle2, FileText, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

const formatActivityDate = (date?: string | null) => {
  if (!date) return 'No date';
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime()) ? 'No date' : format(parsedDate, 'dd/MM/yyyy HH:mm');
};

const getTaskKind = (metadata: unknown) => {
  if (!metadata || typeof metadata !== 'object' || !('taskKind' in metadata)) return 'AI assistance';
  const taskKind = (metadata as { taskKind?: unknown }).taskKind;
  return typeof taskKind === 'string' ? taskKind.replaceAll('-', ' ') : 'AI assistance';
};

const getEvidenceCount = (metadata: unknown) => {
  if (!metadata || typeof metadata !== 'object' || !('context' in metadata)) return 0;
  const context = (metadata as { context?: unknown }).context;
  if (!context || typeof context !== 'object' || !('evidence' in context)) return 0;
  const evidence = (context as { evidence?: unknown }).evidence;
  return Array.isArray(evidence) ? evidence.length : 0;
};

export const PatientAiActivityPage = () => {
  const aiActivityQuery = useAiActivity();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const activity = aiActivityQuery.data ?? [];
  const selectedActivity = activity.find((item) => item.id === selectedId) ?? activity[0] ?? null;

  const counts = useMemo(
    () => ({
      total: activity.length,
      needsReview: activity.filter((item) => item.status === 'NEEDS_REVIEW').length,
      approved: activity.filter((item) => item.status === 'ACCEPTED').length,
      rejected: activity.filter((item) => item.status === 'REJECTED').length
    }),
    [activity]
  );

  if (aiActivityQuery.isFetching && activity.length === 0) {
    return (
      <div className='flex h-full items-center justify-center'>
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className='space-y-5'>
      <div className='flex flex-col gap-3 md:flex-row md:items-start md:justify-between'>
        <div>
          <div className='flex flex-wrap items-center gap-2'>
            <H2>AI activity</H2>
            <Badge variant='outline'>Patient transparency</Badge>
          </div>
          <p className='mt-2 max-w-3xl text-sm text-pretty text-muted-foreground'>
            Review when AI assistance was used, what kind of medical context was involved, and whether a professional
            approved the suggestion before it became part of the evidence record.
          </p>
        </div>
        <Button asChild variant='outline' size='sm'>
          <Link href='/portal/security'>
            <ShieldCheck className='size-4' />
            Security center
          </Link>
        </Button>
      </div>

      <div className='grid gap-3 md:grid-cols-4'>
        <MedicMetric icon={Sparkles} label='AI activities' value={counts.total} />
        <MedicMetric icon={Activity} label='Needs review' value={counts.needsReview} variant={counts.needsReview ? 'yellow' : 'green'} />
        <MedicMetric icon={CheckCircle2} label='Approved' value={counts.approved} />
        <MedicMetric icon={ShieldCheck} label='Rejected' value={counts.rejected} />
      </div>

      <MedicPanel className='overflow-hidden'>
        <div className='grid min-h-[560px] xl:grid-cols-[minmax(0,1fr)_390px]'>
          <section className='border-b border-border xl:border-b-0 xl:border-r'>
            <div className='flex items-center justify-between border-b border-border p-4'>
              <div>
                <div className='font-medium'>AI suggestion history</div>
                <div className='mt-1 text-sm text-muted-foreground'>Newest activity first.</div>
              </div>
              <Badge variant='secondary'>{activity.length} records</Badge>
            </div>

            {activity.length === 0 ? (
              <div className='p-6 text-sm text-muted-foreground'>
                No AI activity has been recorded for this profile yet.
              </div>
            ) : (
              <div>
                {activity.map((item) => (
                  <MedicWorklistRow
                    key={item.id}
                    selected={selectedActivity?.id === item.id}
                    onClick={() => setSelectedId(item.id)}
                    className='grid gap-3 p-3 md:grid-cols-[minmax(0,1fr)_150px]'
                  >
                    <div className='min-w-0'>
                      <div className='flex min-w-0 items-center gap-2'>
                        <Sparkles className='size-4 shrink-0 text-primary' />
                        <span className='truncate font-medium'>{item.title}</span>
                      </div>
                      <p className='mt-1 truncate text-sm text-muted-foreground'>{item.summary}</p>
                      <div className='mt-2 flex flex-wrap gap-1.5'>
                        <MedicStatusBadge>{getTaskKind(item.metadata)}</MedicStatusBadge>
                        <MedicStatusBadge variant={item.status === 'ACCEPTED' ? 'green' : item.status === 'REJECTED' ? 'secondary' : 'yellow'}>
                          {item.status.replaceAll('_', ' ').toLowerCase()}
                        </MedicStatusBadge>
                      </div>
                    </div>
                    <div className='text-sm text-muted-foreground md:text-right'>{formatActivityDate(item.createdAt)}</div>
                  </MedicWorklistRow>
                ))}
              </div>
            )}
          </section>

          <aside className='bg-muted/10 p-4'>
            {selectedActivity ? (
              <div className='space-y-4'>
                <div>
                  <div className='flex items-center gap-2 text-base font-semibold'>
                    <Sparkles className='size-4' />
                    AI use detail
                  </div>
                  <p className='mt-1 text-sm text-muted-foreground'>
                    AI suggestions stay reviewable. Approved suggestions become evidence; rejected suggestions do not.
                  </p>
                </div>

                <div className='rounded-lg border border-border bg-card p-4 text-sm'>
                  <div className='text-lg font-semibold'>{selectedActivity.title}</div>
                  <p className='mt-2 text-muted-foreground'>{selectedActivity.summary}</p>
                </div>

                <DetailRow icon={Activity} label='Task' value={getTaskKind(selectedActivity.metadata)} />
                <DetailRow icon={FileText} label='Evidence used' value={`${getEvidenceCount(selectedActivity.metadata)} source item(s)`} />
                <DetailRow icon={UserCheck} label='Professional review' value={selectedActivity.reviewedAt ? formatActivityDate(selectedActivity.reviewedAt) : 'Waiting for review'} />
                <DetailRow icon={ShieldCheck} label='Patient-visible status' value={selectedActivity.status.replaceAll('_', ' ').toLowerCase()} />

                <Button asChild className='w-full justify-start'>
                  <Link href='/portal'>
                    <ShieldCheck className='size-4' />
                    Back to patient dashboard
                  </Link>
                </Button>
              </div>
            ) : (
              <div className='rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground'>
                Select an AI activity to see the data-use details.
              </div>
            )}
          </aside>
        </div>
      </MedicPanel>
    </div>
  );
};

const DetailRow = ({ icon: Icon, label, value }: { icon: typeof Activity; label: string; value: string }) => (
  <div className='rounded-lg border border-border bg-card p-3 text-sm'>
    <div className='flex items-center gap-2 text-xs font-medium uppercase text-muted-foreground'>
      <Icon className='size-4' />
      {label}
    </div>
    <div className='mt-1 text-pretty'>{value}</div>
  </div>
);

