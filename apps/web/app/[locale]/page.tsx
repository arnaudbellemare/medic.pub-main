import { Button } from '@repo/ui/components/button';
import { Logo } from '@repo/ui/components/logo';
import { ArrowRight, CheckCircle2, ClipboardList, FileText, HeartPulse, ShieldCheck } from 'lucide-react';
import Link from 'next/link';

const trustPoints = ['Clinical teams', 'Patients and helpers', 'Device-ready workflows'];

const workItems = [
  ['Needs review', '8'],
  ['Device imports', '3'],
  ['Unsigned notes', '2'],
  ['Patient portal', '4']
] as const;

const capabilities = [
  {
    icon: FileText,
    title: 'Patient records',
    description: 'Profiles, documents, medical history, appointments, and patient access in one private workspace.'
  },
  {
    icon: ClipboardList,
    title: 'Clinical review',
    description: 'Review documents, device imports, unsigned notes, and consultation prep from one calm queue.'
  },
  {
    icon: ShieldCheck,
    title: 'Private by design',
    description: 'Profile-scoped access, signed files, audit trails, and patient-facing transparency.'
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

        <nav className='medic-entry-nav' aria-label='Public navigation'>
          <a href='#capabilities'>Capabilities</a>
          <a href='#workflow'>Workflow</a>
        </nav>

        <div className='medic-entry-actions'>
          <Button asChild variant='outline' className='medic-entry-secondary'>
            <Link href='/login'>Login</Link>
          </Button>
          <Button asChild className='medic-entry-primary'>
            <Link href='/register'>Create account</Link>
          </Button>
        </div>
      </header>

      <section className='medic-entry-hero'>
        <div className='medic-entry-copy'>
          <p className='medic-entry-eyebrow'>Private medical workspace</p>
          <h1>One calm place for clinical records.</h1>
          <p>
            Medic.pub helps clinics organize patient profiles, documents, timelines, appointments, and patient portal
            access without scattering care across tools.
          </p>

          <div className='medic-entry-buttons'>
            <Button asChild size='lg' className='medic-entry-primary'>
              <Link href='/login'>
                Continue to login
                <ArrowRight aria-hidden='true' className='size-4' />
              </Link>
            </Button>
            <Button asChild size='lg' variant='outline' className='medic-entry-secondary'>
              <Link href='/dashboard'>Open demo</Link>
            </Button>
          </div>

          <div className='medic-entry-tags' aria-label='Who Medic.pub supports'>
            {trustPoints.map((item) => (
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
              <p>Today&apos;s important work</p>
              <h2>Clinical queue</h2>
            </div>
            <HeartPulse aria-hidden='true' className='size-5' />
          </div>

          <div className='medic-entry-metrics'>
            {workItems.map(([label, count]) => (
              <div key={label}>
                <span>{label}</span>
                <strong>{count}</strong>
              </div>
            ))}
          </div>

          <div className='medic-entry-detail'>
            <ClipboardList aria-hidden='true' className='size-5' />
            <div>
              <h3>Next clinical step</h3>
              <p>
                Review new files, confirm patient context, prepare the consultation, then share only approved
                information.
              </p>
            </div>
          </div>
        </aside>
      </section>

      <section id='capabilities' className='medic-entry-capabilities' aria-label='Core capabilities'>
        {capabilities.map((item) => (
          <article key={item.title}>
            <item.icon aria-hidden='true' className='size-5' />
            <h2>{item.title}</h2>
            <p>{item.description}</p>
          </article>
        ))}
      </section>

      <section id='workflow' className='medic-entry-flow'>
        <div>
          <p className='medic-entry-eyebrow'>From intake to patient portal</p>
          <h2>One daily flow clinics can understand in minutes.</h2>
          <p>
            The workspace follows the path of care: select the patient, review the evidence, prepare the visit, and keep
            patients informed.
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
          <p>Login to continue to the clinical dashboard, documents, patient timelines, and portal tools.</p>
        </div>
        <Button asChild className='medic-entry-primary'>
          <Link href='/login'>Continue to login</Link>
        </Button>
      </section>
    </main>
  );
}
