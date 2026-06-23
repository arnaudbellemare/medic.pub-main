'use client';

import { useCurrentMember } from '../member/use-current-member';
import { useWearableConnections } from '../wearable/use-wearable-connections';
import { useWearableMetrics } from '../wearable/use-wearable-metrics';
import { useUpdateWearableSharing } from '../wearable/use-update-wearable-sharing';
import { MedicClinicalDetail, MedicMetric, MedicPanel, MedicStatusBadge, MedicWorklistRow } from '@/components/medic-design-system';
import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { H2 } from '@repo/ui/components/typography';
import type { WearableConnection, WearableMetricDaily } from '@repo/database/schema';
import { Activity, HeartPulse, Moon, ShieldCheck, Smartphone, TrendingUp, Watch } from 'lucide-react';
import { useMemo, useState } from 'react';

const metricLabels: Record<WearableMetricDaily['kind'], string> = {
  HEART_RATE: 'Heart rate',
  RESTING_HEART_RATE: 'Resting HR',
  HEART_RATE_VARIABILITY: 'HRV',
  STEPS: 'Steps',
  SLEEP: 'Sleep',
  SPO2: 'SpO2',
  RESPIRATORY_RATE: 'Respiration',
  TEMPERATURE: 'Temperature',
  BLOOD_PRESSURE: 'Blood pressure',
  GLUCOSE: 'Glucose',
  ACTIVITY: 'Activity',
  READINESS: 'Readiness',
  STRESS: 'Stress'
};

const providerLabels: Record<WearableConnection['provider'], string> = {
  APPLE_HEALTH: 'Apple Health',
  FITBIT: 'Fitbit',
  OURA: 'Oura',
  GARMIN: 'Garmin',
  WHOOP: 'Whoop',
  SAMSUNG_HEALTH: 'Samsung Health',
  GOOGLE_FIT: 'Google Fit',
  MANUAL_IMPORT: 'Manual import',
  OTHER: 'Other'
};

const formatSyncDate = (value?: string | null) => {
  if (!value) return 'Never synced';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Sync date unavailable';
  return date.toLocaleString('en-CA', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const getLatestByKind = (metrics: WearableMetricDaily[]) =>
  metrics.reduce<Record<string, WearableMetricDaily>>((latest, metric) => {
    const previous = latest[metric.kind];
    if (!previous || metric.measuredOn > previous.measuredOn) {
      latest[metric.kind] = metric;
    }
    return latest;
  }, {});

const getConnectionLabel = (connection?: WearableConnection) =>
  connection ? `${providerLabels[connection.provider]} · ${connection.displayName}` : 'Unknown source';

export const WearablesPage = ({ surface = 'professional' }: { surface?: 'patient' | 'professional' }) => {
  const currentMemberQuery = useCurrentMember();
  const connectionsQuery = useWearableConnections();
  const metricsQuery = useWearableMetrics();
  const updateSharingMutation = useUpdateWearableSharing();
  const [selectedConnectionId, setSelectedConnectionId] = useState<string | null>(null);

  const connections = connectionsQuery.data ?? [];
  const metrics = metricsQuery.data ?? [];
  const selectedConnection = connections.find((connection) => connection.id === selectedConnectionId) ?? connections[0];
  const latestByKind = useMemo(() => getLatestByKind(metrics), [metrics]);
  const sharedConnections = connections.filter((connection) => connection.sharingStatus === 'SHARED_WITH_CLINIC');
  const isPatient = surface === 'patient' || currentMemberQuery.data?.clinicRole === 'PATIENT';
  const isLoading = connectionsQuery.isFetching || metricsQuery.isFetching || currentMemberQuery.isFetching;

  const metricCards = [
    latestByKind.RESTING_HEART_RATE,
    latestByKind.STEPS,
    latestByKind.SLEEP,
    latestByKind.SPO2
  ].filter(Boolean) as WearableMetricDaily[];

  const connectionMetrics = selectedConnection
    ? metrics.filter((metric) => metric.connectionId === selectedConnection.id)
    : metrics;

  const careSignals = [
    latestByKind.RESTING_HEART_RATE
      ? {
          title: 'Resting heart rate trend',
          detail: `${latestByKind.RESTING_HEART_RATE.value} ${latestByKind.RESTING_HEART_RATE.unit} on ${
            latestByKind.RESTING_HEART_RATE.measuredOn
          }. Review against symptoms, medication changes, sleep, and activity.`
        }
      : null,
    latestByKind.SLEEP
      ? {
          title: 'Sleep context',
          detail: `${latestByKind.SLEEP.value} ${latestByKind.SLEEP.unit} last recorded. Useful before consultations, medication review, and fatigue complaints.`
        }
      : null,
    latestByKind.SPO2
      ? {
          title: 'Oxygen saturation context',
          detail: `${latestByKind.SPO2.value}${latestByKind.SPO2.unit}. Treat as wellness-device context unless clinically validated.`
        }
      : null
  ].filter(Boolean) as { title: string; detail: string }[];

  if (isLoading) {
    return (
      <div className='flex h-full items-center justify-center'>
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className={`medic-wearables ${isPatient ? 'medic-wearables-patient' : 'medic-wearables-professional'} space-y-5`}>
      <div className='flex flex-col gap-3 md:flex-row md:items-start md:justify-between'>
        <div>
          <div className='flex flex-wrap items-center gap-2'>
            <H2>{isPatient ? 'Wearables' : 'Patient wearable signals'}</H2>
            <Badge variant={sharedConnections.length ? 'green' : 'outline'}>
              {isPatient ? `${sharedConnections.length} shared` : `${connections.length} authorized source${connections.length === 1 ? '' : 's'}`}
            </Badge>
          </div>
          <p className='mt-2 max-w-3xl text-sm text-pretty text-muted-foreground'>
            {isPatient
              ? 'Connect health wearables, review your daily signals, and decide what is shared with your clinic.'
              : 'Review patient-authorized wearable summaries for longitudinal context before consultations and follow-up.'}
          </p>
        </div>
        {isPatient && (
          <Button type='button' disabled variant='secondary'>
            <Smartphone className='size-4' />
            Connect wearable soon
          </Button>
        )}
      </div>

      <div className='grid gap-3 md:grid-cols-4'>
        <MedicMetric icon={Watch} label='Connected sources' value={connections.length} />
        <MedicMetric icon={ShieldCheck} label='Shared with clinic' value={sharedConnections.length} variant={sharedConnections.length ? 'green' : 'outline'} />
        <MedicMetric icon={TrendingUp} label='Daily signals' value={metrics.length} />
        <MedicMetric icon={HeartPulse} label='Care prompts' value={careSignals.length} />
      </div>

      <MedicPanel className='medic-wearables-panel overflow-hidden'>
        <div className='medic-wearables-grid grid min-h-[650px] xl:grid-cols-[280px_minmax(0,1fr)_390px]'>
          <aside className='medic-wearables-source-panel border-b border-border bg-muted/10 p-3 xl:border-b-0 xl:border-r'>
            <div className='mb-3 px-2 text-xs font-semibold uppercase text-muted-foreground'>Sources</div>
            <div className='medic-wearables-source-list space-y-2'>
              {connections.map((connection) => {
                const active = selectedConnection?.id === connection.id;

                return (
                  <button
                    key={connection.id}
                    type='button'
                    aria-pressed={active}
                    className={`medic-wearables-source-button w-full rounded-lg border p-3 text-left text-sm transition-colors ${
                      active ? 'border-primary bg-primary/5' : 'border-border bg-card hover:bg-muted/40'
                    }`}
                    onClick={() => setSelectedConnectionId(connection.id)}
                  >
                    <div className='flex min-w-0 items-start justify-between gap-3'>
                      <span className='flex min-w-0 items-start gap-2'>
                        <Watch aria-hidden='true' className='mt-0.5 size-4 shrink-0 text-muted-foreground' />
                        <span className='min-w-0'>
                          <span className='block truncate font-medium'>{providerLabels[connection.provider]}</span>
                          <span className='mt-0.5 block truncate text-muted-foreground'>{connection.displayName}</span>
                        </span>
                      </span>
                      <MedicStatusBadge
                        variant={connection.status === 'CONNECTED' ? 'green' : connection.status === 'NEEDS_RECONNECT' ? 'secondary' : 'outline'}
                      >
                        {connection.status.replaceAll('_', ' ').toLowerCase()}
                      </MedicStatusBadge>
                    </div>
                    <div className='medic-wearables-source-sync mt-2 text-xs text-muted-foreground'>{formatSyncDate(connection.lastSyncedAt)}</div>
                  </button>
                );
              })}
              {connections.length === 0 && (
                <div className='rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground'>
                  {isPatient ? 'No wearable connected yet.' : 'No patient-shared wearable source.'}
                </div>
              )}
            </div>
          </aside>

          <section className='border-b border-border xl:border-b-0 xl:border-r'>
            <div className='border-b border-border p-4'>
              <div className='flex flex-col gap-2 md:flex-row md:items-center md:justify-between'>
                <div>
                  <div className='font-medium'>{isPatient ? 'My latest stats' : 'Authorized signal summary'}</div>
                  <div className='mt-1 text-sm text-muted-foreground'>
                    Latest daily summaries, not raw high-frequency streams.
                  </div>
                </div>
                <Badge variant='outline'>{metrics.length} records</Badge>
              </div>
            </div>

            <div className='grid gap-3 p-4 md:grid-cols-2'>
              {metricCards.map((metric) => (
                <WearableMetricCard key={`${metric.kind}-${metric.measuredOn}`} metric={metric} />
              ))}
              {metricCards.length === 0 && (
                <div className='rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground md:col-span-2'>
                  No wearable metrics available for this view.
                </div>
              )}
            </div>

            <div className='border-t border-border'>
              {connectionMetrics.slice(-8).map((metric) => (
                <MedicWorklistRow key={metric.id} className='grid gap-3 p-3 md:grid-cols-[minmax(0,1fr)_120px]'>
                  <div className='min-w-0'>
                    <div className='flex items-center gap-2'>
                      <Activity className='size-4 shrink-0 text-primary' />
                      <span className='truncate font-medium'>{metricLabels[metric.kind]}</span>
                    </div>
                    <p className='mt-1 text-sm text-muted-foreground'>
                      {metric.value} {metric.unit} · {metric.measuredOn} · confidence {metric.sourceConfidence}%
                    </p>
                  </div>
                  <MedicStatusBadge>{providerLabels[metric.provider]}</MedicStatusBadge>
                </MedicWorklistRow>
              ))}
            </div>
          </section>

          <aside className='bg-muted/10 p-4'>
            {selectedConnection ? (
              <div className='space-y-4'>
                <div>
                  <div className='flex items-center gap-2 text-base font-semibold'>
                    <Watch className='size-4' />
                    {getConnectionLabel(selectedConnection)}
                  </div>
                  <p className='mt-1 text-sm text-muted-foreground'>
                    {selectedConnection.sharingStatus === 'SHARED_WITH_CLINIC'
                      ? 'This source is visible to authorized clinic staff.'
                      : 'This source is private to the patient portal.'}
                  </p>
                </div>

                <MedicClinicalDetail label='Sharing' value={selectedConnection.sharingStatus.replaceAll('_', ' ').toLowerCase()} />
                <MedicClinicalDetail label='Last sync' value={formatSyncDate(selectedConnection.lastSyncedAt)} />
                <MedicClinicalDetail label='Scopes' value={(selectedConnection.scopes as string[] | null)?.join(', ') ?? 'No scopes recorded'} />

                {isPatient && (
                  <div className='grid gap-2 rounded-lg border border-border bg-card p-3'>
                    <div className='text-sm font-medium'>Clinic sharing</div>
                    <p className='text-sm text-muted-foreground'>
                      You control whether this wearable source is visible to your care team.
                    </p>
                    <Button
                      type='button'
                      variant={selectedConnection.sharingStatus === 'SHARED_WITH_CLINIC' ? 'outline' : 'secondary'}
                      disabled={updateSharingMutation.isPending}
                      onClick={() =>
                        updateSharingMutation.mutate({
                          connectionId: selectedConnection.id,
                          sharingStatus:
                            selectedConnection.sharingStatus === 'SHARED_WITH_CLINIC'
                              ? 'NOT_SHARED'
                              : 'SHARED_WITH_CLINIC'
                        })
                      }
                    >
                      {selectedConnection.sharingStatus === 'SHARED_WITH_CLINIC' ? 'Stop sharing with clinic' : 'Share with clinic'}
                    </Button>
                  </div>
                )}

                <div className='rounded-lg border border-border bg-card p-3'>
                  <div className='flex items-center gap-2 text-sm font-medium'>
                    <Moon className='size-4 text-primary' />
                    Clinical use note
                  </div>
                  <p className='mt-2 text-sm text-muted-foreground'>
                    Wearable data supports trends and patient context. It should be interpreted with symptoms, device
                    limitations, medication changes, and clinically validated measurements.
                  </p>
                </div>

                <div className='space-y-2'>
                  {careSignals.map((signal) => (
                    <div key={signal.title} className='rounded-lg border border-border bg-card p-3 text-sm'>
                      <div className='font-medium'>{signal.title}</div>
                      <p className='mt-1 text-muted-foreground'>{signal.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className='rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground'>
                Select a wearable source to review sharing, sync, and clinical context.
              </div>
            )}
          </aside>
        </div>
      </MedicPanel>
    </div>
  );
};

const WearableMetricCard = ({ metric }: { metric: WearableMetricDaily }) => (
  <div className='rounded-lg border border-border bg-card p-4'>
    <div className='flex items-start justify-between gap-3'>
      <div>
        <div className='text-sm font-medium text-muted-foreground'>{metricLabels[metric.kind]}</div>
        <div className='mt-2 text-2xl font-semibold tabular-nums'>
          {metric.value} <span className='text-sm font-medium text-muted-foreground'>{metric.unit}</span>
        </div>
      </div>
      <MedicStatusBadge variant={metric.sourceConfidence >= 90 ? 'green' : 'outline'}>
        {metric.sourceConfidence}%
      </MedicStatusBadge>
    </div>
    <div className='mt-3 grid h-12 grid-cols-7 items-end gap-1' aria-hidden='true'>
      {[0.48, 0.54, 0.5, 0.62, 0.58, 0.68, 0.74].map((height, index) => (
        <div key={`${metric.id}-${index}`} className='rounded bg-primary/20' style={{ height: `${height * 100}%` }} />
      ))}
    </div>
    <div className='mt-2 text-xs text-muted-foreground'>{metric.measuredOn}</div>
  </div>
);
