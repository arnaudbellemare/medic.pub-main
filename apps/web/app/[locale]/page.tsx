import { Button } from '@repo/ui/components/button';
import { Logo } from '@repo/ui/components/logo';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  DatabaseZap,
  FileSearch,
  LockKeyhole,
  ShieldCheck,
  UsersRound
} from 'lucide-react';
import Link from 'next/link';

const capabilities = [
  {
    icon: ClipboardList,
    title: 'Clinical Inbox',
    description:
      'Review documents, device imports, notes, appointments, and operational tasks from one queue.'
  },
  {
    icon: FileSearch,
    title: 'Evidence Timeline',
    description:
      'Connect every patient event to source files, device data, audit trails, and clinical decisions.'
  },
  {
    icon: Activity,
    title: 'Device & wearable data',
    description:
      'Prepare the workspace for lab exports, DICOM/HL7, and patient-approved wearable insights.'
  },
  {
    icon: ShieldCheck,
    title: 'Patient transparency',
    description:
      'Give patients and family helpers controlled access to documents, history, AI activity, and security logs.'
  }
];

const workflows = [
  'Patient profile selection',
  'Document and import review',
  'Consultation preparation',
  'Patient portal sharing'
];

export default function Home() {
  return (
    <main className='min-h-screen bg-background text-foreground'>
      <header className='sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur'>
        <div className='mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8'>
          <Link href='/' className='flex items-center gap-3' aria-label='Medic.pub home'>
            <Logo />
          </Link>
          <nav className='flex items-center gap-2' aria-label='Public navigation'>
            <Button asChild variant='ghost' size='sm'>
              <Link href='/login'>Login</Link>
            </Button>
            <Button asChild size='sm'>
              <Link href='/register'>
                Sign up
                <ArrowRight className='size-4' />
              </Link>
            </Button>
          </nav>
        </div>
      </header>

      <section className='mx-auto grid min-h-[calc(100vh-4rem)] max-w-7xl items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:px-8'>
        <div className='max-w-2xl'>
          <div className='inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground'>
            <LockKeyhole className='size-3.5' />
            Secure clinical workspace
          </div>
          <h1 className='mt-5 text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl'>
            Medic.pub
          </h1>
          <p className='mt-5 text-lg leading-8 text-muted-foreground'>
            A patient-centered workspace for clinics to manage profiles, documents, medical
            timelines, device imports, appointments, stock, and patient portal access.
          </p>
          <div className='mt-8 flex flex-col gap-3 sm:flex-row'>
            <Button asChild size='lg'>
              <Link href='/login'>
                Login to workspace
                <ArrowRight className='size-4' />
              </Link>
            </Button>
            <Button asChild variant='outline' size='lg'>
              <Link href='/register'>Create clinic account</Link>
            </Button>
          </div>
          <div className='mt-8 grid gap-3 text-sm text-muted-foreground sm:grid-cols-3'>
            {['Clinical teams', 'Patients and helpers', 'Device-ready workflows'].map((item) => (
              <div key={item} className='flex items-center gap-2'>
                <CheckCircle2 className='size-4 text-emerald-600' />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className='rounded-xl border border-border bg-card shadow-sm'>
          <div className='flex items-center justify-between border-b border-border px-4 py-3'>
            <div>
              <p className='text-sm font-semibold'>Clinic operations</p>
              <p className='text-xs text-muted-foreground'>Today&apos;s workspace</p>
            </div>
            <Button asChild size='sm' variant='outline'>
              <Link href='/dashboard'>Open demo</Link>
            </Button>
          </div>
          <div className='grid min-h-[430px] grid-cols-[150px_1fr]'>
            <aside className='border-r border-border bg-muted/25 p-3'>
              {['Needs review', 'Device imports', 'Unsigned notes', 'Patient portal'].map(
                (item, index) => (
                  <div
                    key={item}
                    className={`mb-1 flex items-center justify-between rounded-md px-2.5 py-2 text-xs ${
                      index === 0
                        ? 'bg-card text-foreground shadow-sm ring-1 ring-border'
                        : 'text-muted-foreground'
                    }`}
                  >
                    <span>{item}</span>
                    <span>{[8, 3, 2, 4][index]}</span>
                  </div>
                )
              )}
            </aside>
            <div className='p-3'>
              {[
                ['Lab PDF uploaded', 'Match patient, review OCR summary', 'Document'],
                ['ECG device import', 'Confirm source file and parsed values', 'Device'],
                ['Consultation tomorrow', 'Prepare brief from history and documents', 'Appointment'],
                ['Stock alert', 'Medication linked to planned procedure', 'Pharmacy']
              ].map(([title, detail, type]) => (
                <div key={title} className='mb-2 rounded-lg border border-border bg-background p-3'>
                  <div className='flex items-center justify-between gap-3'>
                    <div className='min-w-0'>
                      <div className='truncate text-sm font-medium'>{title}</div>
                      <div className='mt-1 truncate text-xs text-muted-foreground'>{detail}</div>
                    </div>
                    <span className='shrink-0 rounded-md border border-border px-2 py-1 text-xs text-muted-foreground'>
                      {type}
                    </span>
                  </div>
                </div>
              ))}
              <div className='mt-3 rounded-lg border border-dashed border-border bg-muted/25 p-4'>
                <p className='text-sm font-medium'>Right-side clinical detail</p>
                <p className='mt-1 text-sm leading-6 text-muted-foreground'>
                  Source files, AI suggestions, patient match decisions, and audit evidence stay
                  visible beside the work queue.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id='platform' className='border-y border-border bg-card/40'>
        <div className='mx-auto grid max-w-7xl gap-3 px-4 py-10 sm:px-6 md:grid-cols-4 lg:px-8'>
          {capabilities.map((item) => (
            <div key={item.title} className='rounded-lg border border-border bg-background p-4 shadow-sm'>
              <item.icon className='size-5 text-muted-foreground' />
              <h2 className='mt-4 text-sm font-semibold'>{item.title}</h2>
              <p className='mt-2 text-sm leading-6 text-muted-foreground'>{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section
        id='workflow'
        className='mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:px-8'
      >
        <div>
          <h2 className='text-3xl font-semibold'>From intake to patient portal.</h2>
          <p className='mt-3 text-sm leading-6 text-muted-foreground'>
            The core flow is designed to choose a patient, review incoming information, prepare the
            consultation, then share approved records with the patient.
          </p>
        </div>
        <div className='grid gap-2'>
          {workflows.map((item, index) => (
            <div
              key={item}
              className='flex items-center gap-3 rounded-lg border border-border bg-card p-3 shadow-sm'
            >
              <span className='flex size-7 items-center justify-center rounded-md border border-border bg-background text-xs'>
                {index + 1}
              </span>
              <span className='text-sm font-medium'>{item}</span>
              <CheckCircle2 className='ml-auto size-4 text-emerald-600' />
            </div>
          ))}
        </div>
      </section>

      <section id='security' className='border-t border-border bg-card/60'>
        <div className='mx-auto flex max-w-7xl flex-col gap-5 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8'>
          <div className='max-w-2xl'>
            <div className='flex items-center gap-2 text-sm font-semibold'>
              <DatabaseZap className='size-4' />
              Built for private medical data
            </div>
            <p className='mt-2 text-sm leading-6 text-muted-foreground'>
              Profile-scoped access, audit trails, signed-file access, patient transparency, and
              future AI workflows built around evidence and human review.
            </p>
          </div>
          <Button asChild variant='outline'>
            <Link href='/login'>
              Continue to login
              <UsersRound className='size-4' />
            </Link>
          </Button>
        </div>
      </section>
    </main>
  );
}
