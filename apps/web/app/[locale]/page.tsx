import { Button } from '@repo/ui/components/button';
import { Logo } from '@repo/ui/components/logo';
import { Activity, ArrowRight, CheckCircle2, ClipboardList, FileText, ShieldCheck, Stethoscope } from 'lucide-react';
import Link from 'next/link';

const workItems = [
  ['Needs review', '8'],
  ['Device imports', '3'],
  ['Unsigned notes', '2'],
  ['Patient portal', '4']
] as const;

const inboxItems = [
  ['Lab PDF uploaded', 'Match patient and review the extracted summary', 'Document'],
  ['ECG device import', 'Confirm source file and parsed values', 'Device'],
  ['Consultation tomorrow', 'Prepare brief from history and documents', 'Appointment'],
  ['Stock alert', 'Medication linked to a planned procedure', 'Pharmacy']
] as const;

const capabilities = [
  {
    icon: FileText,
    title: 'Patient records',
    description: 'Profiles, documents, medical history, appointments, and patient access in one private workspace.'
  },
  {
    icon: ClipboardList,
    title: 'Clinical Inbox',
    description: 'Review documents, device imports, unsigned notes, and operational tasks from one calm queue.'
  },
  {
    icon: Activity,
    title: 'Device-ready workflows',
    description: 'Prepare the workspace for lab exports, imaging metadata, HL7/DICOM, and wearable insights.'
  },
  {
    icon: ShieldCheck,
    title: 'Patient transparency',
    description: 'Show patients approved records, security history, AI activity, and shared access controls.'
  }
] as const;

const workflow = ['Choose a patient', 'Review incoming records', 'Prepare the appointment', 'Share approved documents'];

export default function Home() {
  return (
    <main className='medic-entry-page'>
      <header className='medic-entry-header'>
        <Link href='/' className='medic-entry-brand' aria-label='Medic.pub home'>
          <Logo size={118} />
        </Link>
        <nav aria-label='Public navigation' className='medic-entry-nav'>
          <Link href='/login'>Login</Link>
          <Link href='/register'>Create clinic account</Link>
        </nav>
      </header>

      <section className='medic-entry-hero'>
        <div className='medic-entry-copy'>
          <p className='medic-entry-eyebrow'>Secure clinical workspace</p>
          <h1>A calmer way to manage patient care.</h1>
          <p>
            Medic.pub helps clinics organize patient profiles, documents, timelines, appointments, device imports,
            pharmacy work, and patient portal access in one private workspace.
          </p>
          <div className='medic-entry-actions'>
            <Button asChild className='medic-entry-primary'>
              <Link href='/login'>
                Login to workspace
                <ArrowRight aria-hidden='true' className='size-4' />
              </Link>
            </Button>
            <Button asChild variant='outline' className='medic-entry-secondary'>
              <Link href='/register'>Create clinic account</Link>
            </Button>
          </div>
          <div className='medic-entry-tags' aria-label='Workspace audiences'>
            {['Clinical teams', 'Patients and helpers', 'Device-ready workflows', 'Clinic operations'].map((item) => (
              <span key={item}>
                <CheckCircle2 aria-hidden='true' className='size-4' />
                {item}
              </span>
            ))}
          </div>
        </div>

        <aside className='medic-entry-preview' aria-label="Today's workspace preview">
          <div className='medic-entry-preview-head'>
            <div>
              <p>Today&apos;s workspace</p>
              <h2>Clinical work queue</h2>
            </div>
            <Button asChild variant='outline' size='sm' className='medic-entry-secondary'>
              <Link href='/dashboard'>Open demo</Link>
            </Button>
          </div>

          <div className='medic-entry-metrics'>
            {workItems.map(([label, count]) => (
              <div key={label}>
                <span>{label}</span>
                <strong>{count}</strong>
              </div>
            ))}
          </div>

          <div className='medic-entry-worklist'>
            {inboxItems.map(([title, description, type]) => (
              <article key={title}>
                <div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
                <span>{type}</span>
              </article>
            ))}
          </div>

          <div className='medic-entry-detail'>
            <Stethoscope aria-hidden='true' className='size-5' />
            <div>
              <h3>Right-side clinical detail</h3>
              <p>Source files, AI suggestions, patient match decisions, and audit evidence stay visible beside work.</p>
            </div>
          </div>
        </aside>
      </section>

      <section className='medic-entry-capabilities' aria-label='Core capabilities'>
        {capabilities.map((item) => (
          <article key={item.title}>
            <item.icon aria-hidden='true' className='size-5' />
            <h2>{item.title}</h2>
            <p>{item.description}</p>
          </article>
        ))}
      </section>

      <section className='medic-entry-flow'>
        <div>
          <p className='medic-entry-eyebrow'>From intake to patient portal</p>
          <h2>One clinical flow people can understand in minutes.</h2>
          <p>
            Select a patient, review incoming information, prepare the consultation, then share only approved records
            with the patient and their helpers.
          </p>
        </div>
        <ol>
          {workflow.map((item, index) => (
            <li key={item}>
              <span>{index + 1}</span>
              {item}
            </li>
          ))}
        </ol>
      </section>

      <section className='medic-entry-cta'>
        <div>
          <p className='medic-entry-eyebrow'>Built for private medical data</p>
          <h2>Ready to enter the workspace?</h2>
          <p>Profile-scoped access, audit trails, signed-file access, and human-reviewed AI workflows.</p>
        </div>
        <Button asChild className='medic-entry-primary'>
          <Link href='/login'>Continue to login</Link>
        </Button>
      </section>
    </main>
  );
}
