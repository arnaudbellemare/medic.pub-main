'use client';

import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  CreditCard,
  FlaskConical,
  HeartPulse,
  Loader2,
  MapPin,
  Monitor,
  Pill,
  Search,
  ShieldCheck,
  Smartphone,
  Stethoscope
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { Dispatch, SetStateAction, useEffect, useState } from 'react';

type PublicScreenMode = 'waiting-room' | 'kiosk';
type QueueEntry = {
  ticket: string;
  name: string;
  reason: string;
  createdAt: string;
};
type QueueCall = QueueEntry & {
  room: string;
  calledAt: string;
};
type QueueState = {
  waiting: QueueEntry[];
  calls: QueueCall[];
};
type KioskStep = 'idle' | 'scan' | 'welcome' | 'walkin' | 'ticket';

const queueStorageKey = 'medicpub-public-access-queue';

const defaultQueueState: QueueState = {
  waiting: [
    { ticket: 'A-039', name: 'Fatima H.', reason: 'Cardiology consultation', createdAt: '2026-07-03T12:48:00Z' },
    { ticket: 'A-040', name: 'Amine R.', reason: 'Lab sample', createdAt: '2026-07-03T12:51:00Z' },
    { ticket: 'A-041', name: 'Kenza S.', reason: 'Follow-up visit', createdAt: '2026-07-03T12:54:00Z' },
    { ticket: 'A-042', name: 'Zakaria M.', reason: 'Urgent triage', createdAt: '2026-07-03T12:58:00Z' }
  ],
  calls: [
    { ticket: 'A-038', name: 'Brahim K.', reason: 'Orthopedics', room: '04', createdAt: '2026-07-03T12:42:00Z', calledAt: '2026-07-03T13:03:00Z' },
    { ticket: 'A-037', name: 'Chahinez L.', reason: 'Cardiology', room: '02', createdAt: '2026-07-03T12:36:00Z', calledAt: '2026-07-03T12:56:00Z' },
    { ticket: 'A-036', name: 'Dalia A.', reason: 'Lab sample', room: '07', createdAt: '2026-07-03T12:30:00Z', calledAt: '2026-07-03T12:49:00Z' }
  ]
};

const readQueueState = () => {
  if (typeof window === 'undefined') return defaultQueueState;

  try {
    const stored = window.localStorage.getItem(queueStorageKey);
    if (!stored) return defaultQueueState;
    const parsed = JSON.parse(stored) as QueueState;
    if (!Array.isArray(parsed.waiting) || !Array.isArray(parsed.calls)) return defaultQueueState;
    return parsed;
  } catch {
    return defaultQueueState;
  }
};

const writeQueueState = (state: QueueState) => {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(queueStorageKey, JSON.stringify(state));
};

const getNextTicket = (state: QueueState) => {
  const numbers = [...state.waiting, ...state.calls]
    .map((entry) => Number(entry.ticket.replace(/\D/g, '')))
    .filter((value) => Number.isFinite(value));
  const nextNumber = Math.max(42, ...numbers) + 1;
  return `A-${String(nextNumber).padStart(3, '0')}`;
};

const formatClock = () =>
  new Intl.DateTimeFormat('en-CA', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).format(new Date());

const routeLinks = [
  { label: "Salle d'attente", href: '/waiting-room', icon: Monitor },
  { label: 'Borne', href: '/kiosk', icon: Smartphone }
];

export const PublicAccessScreensPage = ({ mode }: { mode: PublicScreenMode }) => {
  const [queueState, setQueueState] = useState<QueueState>(defaultQueueState);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    setQueueState(readQueueState());
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (isHydrated) {
      writeQueueState(queueState);
    }
  }, [isHydrated, queueState]);

  return (
    <main className='mx-auto flex w-full max-w-[1280px] flex-col gap-5 px-3 pb-10 md:px-6'>
      <section className='rounded-lg border border-border bg-card p-4 shadow-sm md:p-5'>
        <div className='flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between'>
          <div className='min-w-0'>
            <div className='flex flex-wrap items-center gap-2'>
              <h1 className='text-3xl font-semibold tracking-tight text-balance'>
                {mode === 'waiting-room' ? "Salle d'attente" : 'Borne patient'}
              </h1>
              <Badge variant='outline'>Public access role</Badge>
            </div>
            <p className='mt-2 max-w-3xl text-sm leading-6 text-muted-foreground'>
              {mode === 'waiting-room'
                ? 'TV-safe queue view for called tickets, next patients, rooms, and estimated wait time.'
                : 'Self check-in flow for patient identity, appointment confirmation, walk-in reason, and ticket creation.'}
            </p>
          </div>
          <div className='flex flex-wrap gap-2'>
            {routeLinks.map((route) => {
              const Icon = route.icon;
              const active = (mode === 'waiting-room' && route.href === '/waiting-room') || (mode === 'kiosk' && route.href === '/kiosk');

              return (
                <Button key={route.href} asChild variant={active ? 'default' : 'outline'} className='rounded-lg'>
                  <Link href={route.href}>
                    <Icon aria-hidden='true' className='size-4' />
                    {route.label}
                  </Link>
                </Button>
              );
            })}
          </div>
        </div>
      </section>

      {mode === 'waiting-room' ? (
        <WaitingRoomSurface queueState={queueState} setQueueState={setQueueState} />
      ) : (
        <KioskSurface queueState={queueState} setQueueState={setQueueState} />
      )}
    </main>
  );
};

const WaitingRoomSurface = ({
  queueState,
  setQueueState
}: {
  queueState: QueueState;
  setQueueState: Dispatch<SetStateAction<QueueState>>;
}) => {
  const [clock, setClock] = useState('');
  const activeCall = queueState.calls[0];
  const averageWait = 6 + queueState.waiting.length * 4;

  useEffect(() => {
    const updateClock = () => setClock(formatClock());
    updateClock();
    const interval = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const callNext = () => {
    setQueueState((current) => {
      if (current.waiting.length === 0) return current;
      const next = current.waiting[0];
      if (!next) return current;
      const rest = current.waiting.slice(1);
      const room = String(((current.calls.length + rest.length) % 8) + 1).padStart(2, '0');
      const called: QueueCall = { ...next, room, calledAt: new Date().toISOString() };

      return {
        waiting: rest,
        calls: [called, ...current.calls].slice(0, 4)
      };
    });
  };

  const resetQueue = () => setQueueState(defaultQueueState);

  return (
    <section className='grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_360px]'>
      <div className='rounded-lg border border-border bg-card p-4 shadow-sm md:p-5'>
        <div className='flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between'>
          <div>
            <div className='text-xs font-semibold uppercase text-muted-foreground'>Waiting room display</div>
            <div className='mt-1 text-2xl font-semibold tracking-tight'>Consultations and triage</div>
          </div>
          <div className='flex items-center gap-2 rounded-lg border border-border bg-muted/20 px-3 py-2 font-mono text-xl font-semibold tabular-nums'>
            <Clock aria-hidden='true' className='size-5 text-primary' />
            {clock || '--:--:--'}
          </div>
        </div>

        <div className='mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_220px]'>
          <div className='rounded-lg border border-primary/30 bg-primary/10 p-5 text-center'>
            <div className='text-xs font-semibold uppercase tracking-[0.18em] text-primary'>Now calling</div>
            <div className='mt-4 text-7xl font-semibold tracking-tight tabular-nums text-foreground md:text-8xl'>
              {activeCall?.ticket ?? '-'}
            </div>
            <div className='mt-3 text-xl font-medium text-muted-foreground'>{activeCall?.name ?? 'Queue is empty'}</div>
            <div className='mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-3xl font-semibold text-primary-foreground'>
              <MapPin aria-hidden='true' className='size-7' />
              Room {activeCall?.room ?? '--'}
            </div>
          </div>

          <div className='grid gap-3'>
            <QueueStat label='People waiting' value={String(queueState.waiting.length)} />
            <QueueStat label='Estimated wait' value={`~${averageWait} min`} />
            <QueueStat label='Called today' value={String(queueState.calls.length)} />
          </div>
        </div>

        <div className='mt-5 flex flex-wrap gap-2'>
          <Button className='rounded-lg' onClick={callNext} disabled={queueState.waiting.length === 0}>
            <ArrowRight aria-hidden='true' className='size-4' />
            Call next ticket
          </Button>
          <Button className='rounded-lg' variant='outline' onClick={resetQueue}>
            Reset demo queue
          </Button>
        </div>

        <div className='mt-5 grid gap-3 md:grid-cols-3'>
          {queueState.calls.slice(1, 4).map((call) => (
            <div key={`${call.ticket}-${call.calledAt}`} className='rounded-lg border border-border bg-muted/15 p-3'>
              <div className='text-2xl font-semibold tabular-nums'>{call.ticket}</div>
              <div className='mt-1 text-sm text-muted-foreground'>Room {call.room}</div>
            </div>
          ))}
        </div>
      </div>

      <aside className='rounded-lg border border-border bg-card p-4 shadow-sm'>
        <div className='flex items-center justify-between gap-3'>
          <div>
            <div className='text-xs font-semibold uppercase text-muted-foreground'>Next tickets</div>
            <h2 className='mt-1 text-xl font-semibold tracking-tight'>Queue</h2>
          </div>
          <Badge variant='outline'>{queueState.waiting.length} waiting</Badge>
        </div>
        <div className='mt-4 divide-y divide-border'>
          {queueState.waiting.length === 0 ? (
            <div className='rounded-lg border border-dashed border-border p-5 text-sm text-muted-foreground'>No patients waiting.</div>
          ) : (
            queueState.waiting.slice(0, 6).map((entry) => (
              <div key={entry.ticket} className='flex items-center justify-between gap-3 py-3'>
                <div className='min-w-0'>
                  <div className='font-semibold tabular-nums'>{entry.ticket}</div>
                  <div className='truncate text-sm text-muted-foreground'>{entry.name}</div>
                </div>
                <Badge variant='secondary'>{entry.reason}</Badge>
              </div>
            ))
          )}
        </div>
      </aside>
    </section>
  );
};

const KioskSurface = ({
  queueState,
  setQueueState
}: {
  queueState: QueueState;
  setQueueState: Dispatch<SetStateAction<QueueState>>;
}) => {
  const [step, setStep] = useState<KioskStep>('idle');
  const [issuedTicket, setIssuedTicket] = useState<QueueEntry | null>(null);
  const averageWait = 6 + queueState.waiting.length * 4;

  useEffect(() => {
    if (step !== 'scan') return;
    const timeout = window.setTimeout(() => setStep('welcome'), 850);
    return () => window.clearTimeout(timeout);
  }, [step]);

  const createTicket = (reason: string) => {
    setQueueState((current) => {
      const entry: QueueEntry = {
        ticket: getNextTicket(current),
        name: 'Yasmine Haddad',
        reason,
        createdAt: new Date().toISOString()
      };

      setIssuedTicket(entry);
      return { ...current, waiting: [...current.waiting, entry] };
    });
    setStep('ticket');
  };

  return (
    <section className='grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]'>
      <div className='rounded-lg border border-border bg-card p-4 shadow-sm md:p-5'>
        <div className='mx-auto flex min-h-[560px] max-w-xl flex-col justify-center rounded-lg border border-border bg-background p-5 text-center shadow-sm md:p-8'>
          <div className='mx-auto flex size-14 items-center justify-center rounded-lg border border-border bg-muted/30 text-primary'>
            <Smartphone aria-hidden='true' className='size-7' />
          </div>
          <div className='mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground'>Medic.pub kiosk</div>

          {step === 'idle' ? (
            <>
              <h2 className='mt-4 text-3xl font-semibold tracking-tight'>Approach patient card</h2>
              <p className='mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground'>
                Verify identity, confirm the appointment, or create a walk-in ticket for the waiting room.
              </p>
              <Button className='mx-auto mt-6 h-12 rounded-lg px-6' onClick={() => setStep('scan')}>
                <CreditCard aria-hidden='true' className='size-4' />
                Scan patient card
              </Button>
            </>
          ) : null}

          {step === 'scan' ? (
            <>
              <div className='mx-auto mt-7 flex size-20 items-center justify-center rounded-lg bg-primary/10 text-primary'>
                <Loader2 aria-hidden='true' className='size-9 animate-spin' />
              </div>
              <h2 className='mt-5 text-3xl font-semibold tracking-tight'>Reading card...</h2>
              <p className='mt-2 text-sm text-muted-foreground'>Checking identity and appointment status.</p>
            </>
          ) : null}

          {step === 'welcome' ? (
            <>
              <div className='mx-auto mt-6 flex size-20 items-center justify-center rounded-full bg-primary text-2xl font-semibold text-primary-foreground'>
                YH
              </div>
              <h2 className='mt-5 text-3xl font-semibold tracking-tight'>Hello, Yasmine Haddad</h2>
              <div className='mt-2 flex justify-center'>
                <Badge variant='green'>
                  <ShieldCheck aria-hidden='true' className='size-3.5' />
                  Identity verified
                </Badge>
              </div>
              <div className='mt-5 rounded-lg border border-border bg-muted/20 p-4'>
                <div className='text-xs font-semibold uppercase text-muted-foreground'>Your appointment today</div>
                <div className='mt-2 text-4xl font-semibold tabular-nums'>14:30</div>
                <div className='mt-1 text-sm font-medium text-muted-foreground'>Dr. Benali - Cardiology</div>
              </div>
              <div className='mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center'>
                <Button className='h-12 rounded-lg px-5' onClick={() => createTicket('Appointment')}>
                  <CheckCircle2 aria-hidden='true' className='size-4' />
                  Confirm arrival
                </Button>
                <Button className='h-12 rounded-lg px-5' variant='outline' onClick={() => setStep('walkin')}>
                  Other reason
                </Button>
              </div>
            </>
          ) : null}

          {step === 'walkin' ? (
            <>
              <h2 className='mt-6 text-3xl font-semibold tracking-tight'>Reason for visit</h2>
              <p className='mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground'>
                A queue ticket will be generated and sent to the waiting room display.
              </p>
              <div className='mt-6 grid gap-3 sm:grid-cols-3'>
                <KioskReason icon={Stethoscope} label='Consultation' onClick={() => createTicket('Consultation')} />
                <KioskReason icon={AlertTriangle} label='Emergency' onClick={() => createTicket('Emergency')} />
                <KioskReason icon={FlaskConical} label='Lab sample' onClick={() => createTicket('Lab sample')} />
              </div>
            </>
          ) : null}

          {step === 'ticket' && issuedTicket ? (
            <>
              <div className='mx-auto mt-6 flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary'>
                <CheckCircle2 aria-hidden='true' className='size-8' />
              </div>
              <h2 className='mt-5 text-3xl font-semibold tracking-tight'>Check-in confirmed</h2>
              <div className='mt-5 rounded-lg bg-primary p-5 text-primary-foreground'>
                <div className='text-xs font-semibold uppercase tracking-[0.18em] opacity-80'>Your ticket</div>
                <div className='mt-2 text-6xl font-semibold tabular-nums'>{issuedTicket.ticket}</div>
                <div className='mt-3 text-sm font-medium'>Go to waiting room zone 2. Estimated wait ~{averageWait} min.</div>
              </div>
              <div className='mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm font-medium text-amber-800'>
                <Pill aria-hidden='true' className='mr-2 inline size-4' />
                Prescription renewal is ready at the pharmacy desk.
              </div>
              <Button className='mt-5 rounded-lg' variant='outline' onClick={() => setStep('idle')}>
                Start next check-in
              </Button>
            </>
          ) : null}
        </div>
      </div>

      <aside className='rounded-lg border border-border bg-card p-4 shadow-sm'>
        <div className='flex items-center justify-between gap-3'>
          <div>
            <div className='text-xs font-semibold uppercase text-muted-foreground'>Kiosk effects</div>
            <h2 className='mt-1 text-xl font-semibold tracking-tight'>Connected queue</h2>
          </div>
          <Badge variant='outline'>{queueState.waiting.length} waiting</Badge>
        </div>
        <div className='mt-4 space-y-3'>
          <EffectRow icon={ShieldCheck} label='Identity verification' value='Patient card matched to active profile.' />
          <EffectRow icon={CalendarClock} label='Appointment check-in' value='Arrival ticket can be sent to the queue.' />
          <EffectRow icon={Monitor} label='Waiting room link' value='Issued tickets appear in the shared queue state.' />
          <EffectRow icon={HeartPulse} label='Care-team signal' value='Staff can use the ticket for triage flow.' />
        </div>
        <div className='mt-5 rounded-lg border border-border bg-muted/15 p-3'>
          <div className='flex items-center gap-2 text-sm font-semibold'>
            <Search aria-hidden='true' className='size-4 text-primary' />
            Next waiting ticket
          </div>
          <div className='mt-2 text-sm text-muted-foreground'>
            {queueState.waiting[0]
              ? `${queueState.waiting[0].ticket} - ${queueState.waiting[0].name} (${queueState.waiting[0].reason})`
              : 'No active ticket in the queue.'}
          </div>
        </div>
      </aside>
    </section>
  );
};

const QueueStat = ({ label, value }: { label: string; value: string }) => (
  <div className='rounded-lg border border-border bg-card p-4'>
    <div className='text-sm font-medium text-muted-foreground'>{label}</div>
    <div className='mt-3 text-3xl font-semibold tabular-nums'>{value}</div>
  </div>
);

const KioskReason = ({
  icon: Icon,
  label,
  onClick
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
}) => (
  <button
    type='button'
    onClick={onClick}
    className='flex min-h-28 flex-col items-center justify-center gap-3 rounded-lg border border-border bg-card p-3 text-sm font-semibold transition-colors hover:border-primary hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
  >
    <Icon aria-hidden='true' className='size-7' />
    {label}
  </button>
);

const EffectRow = ({
  icon: Icon,
  label,
  value
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) => (
  <div className='rounded-lg border border-border bg-muted/15 p-3'>
    <div className='flex items-center gap-2 text-sm font-semibold'>
      <Icon aria-hidden='true' className='size-4 text-primary' />
      {label}
    </div>
    <div className='mt-1 text-sm leading-6 text-muted-foreground'>{value}</div>
  </div>
);
