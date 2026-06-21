import { Button } from '@repo/ui/components/button';
import { Logo } from '@repo/ui/components/logo';
import Link from 'next/link';

const trustPoints = ['Clinical teams', 'Patients and helpers', 'Device-ready workflows'];

const capabilities = [
  {
    title: 'Patient records',
    description: 'Profiles, documents, history, appointments, and shared patient access in one place.'
  },
  {
    title: 'Clinical review',
    description: 'A calm queue for documents, device imports, consultation prep, and follow-up work.'
  },
  {
    title: 'Private by design',
    description: 'Profile-scoped access, signed files, audit trails, and patient-facing transparency.'
  }
];

const workflow = [
  'Choose a patient',
  'Review incoming records',
  'Prepare the appointment',
  'Share approved documents'
];

export default function Home() {
  return (
    <main className='min-h-screen bg-[#fbfaf7] text-[#1f2420]'>
      <header className='border-b border-[#e7e3db] bg-[#fbfaf7]/95 backdrop-blur'>
        <div className='mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8'>
          <Link href='/' className='flex items-center gap-3' aria-label='Medic.pub home'>
            <Logo size={118} className='h-8 w-auto' />
          </Link>

          <nav className='flex items-center gap-2' aria-label='Public navigation'>
            <Button asChild variant='ghost' size='sm' className='text-[#454a45] hover:bg-[#f0ede7]'>
              <Link href='/login'>Login</Link>
            </Button>
            <Button asChild size='sm' className='bg-[#1f2420] text-white hover:bg-[#353a35]'>
              <Link href='/register'>Create account</Link>
            </Button>
          </nav>
        </div>
      </header>

      <section className='mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8'>
        <div>
          <p className='text-sm font-medium text-[#6f756f]'>Secure clinical workspace</p>
          <h1 className='mt-5 max-w-3xl text-5xl font-semibold leading-[1.04] tracking-[-0.03em] text-[#1f2420] sm:text-6xl lg:text-7xl'>
            A calmer way to manage patient care.
          </h1>
          <p className='mt-6 max-w-2xl text-lg leading-8 text-[#676d67]'>
            Medic.pub helps clinics organize patient profiles, documents, timelines, appointments,
            device imports, stock tasks, and patient portal access in one private workspace.
          </p>

          <div className='mt-9 flex flex-col gap-3 sm:flex-row'>
            <Button asChild size='lg' className='bg-[#1f2420] px-6 text-white hover:bg-[#353a35]'>
              <Link href='/login'>Login to workspace</Link>
            </Button>
            <Button
              asChild
              variant='outline'
              size='lg'
              className='border-[#d8d2c7] bg-white px-6 text-[#1f2420] hover:bg-[#f4f1eb]'
            >
              <Link href='/register'>Create clinic account</Link>
            </Button>
          </div>

          <div className='mt-10 grid gap-2 text-sm text-[#6f756f] sm:grid-cols-3'>
            {trustPoints.map((item) => (
              <div key={item} className='rounded-lg border border-[#e7e3db] bg-white/70 px-3 py-2'>
                {item}
              </div>
            ))}
          </div>
        </div>

        <div className='rounded-xl border border-[#e0dbd2] bg-white p-4 shadow-[0_24px_80px_rgba(31,36,32,0.07)]'>
          <div className='rounded-lg border border-[#ebe7df] bg-[#fbfaf7] p-4'>
            <div className='flex items-start justify-between gap-4'>
              <div>
                <p className='text-sm font-semibold text-[#1f2420]'>Today&apos;s workspace</p>
                <p className='mt-1 text-sm text-[#7a807a]'>The important work, ready to review.</p>
              </div>
              <Button asChild variant='outline' size='sm' className='border-[#d8d2c7] bg-white'>
                <Link href='/dashboard'>Open demo</Link>
              </Button>
            </div>

            <div className='mt-5 grid gap-2'>
              {[
                ['Needs review', '8'],
                ['Device imports', '3'],
                ['Unsigned notes', '2'],
                ['Patient portal', '4']
              ].map(([label, count]) => (
                <div
                  key={label}
                  className='flex items-center justify-between rounded-lg border border-[#e7e3db] bg-white px-3 py-2.5'
                >
                  <span className='text-sm text-[#454a45]'>{label}</span>
                  <span className='text-sm font-semibold text-[#1f2420]'>{count}</span>
                </div>
              ))}
            </div>

            <div className='mt-5 rounded-lg border border-[#e7e3db] bg-white p-4'>
              <p className='text-sm font-semibold text-[#1f2420]'>Next clinical step</p>
              <p className='mt-2 text-sm leading-6 text-[#6f756f]'>
                Review new files, confirm patient context, prepare the consultation, then share only
                approved information with the patient.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className='border-y border-[#e7e3db] bg-white'>
        <div className='mx-auto grid max-w-6xl gap-3 px-4 py-10 sm:px-6 md:grid-cols-3 lg:px-8'>
          {capabilities.map((item) => (
            <article key={item.title} className='rounded-xl border border-[#e7e3db] bg-[#fbfaf7] p-5'>
              <h2 className='text-base font-semibold text-[#1f2420]'>{item.title}</h2>
              <p className='mt-3 text-sm leading-6 text-[#676d67]'>{item.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className='mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:px-8'>
        <div>
          <p className='text-sm font-medium text-[#6f756f]'>From intake to patient portal</p>
          <h2 className='mt-3 text-3xl font-semibold tracking-[-0.02em] text-[#1f2420]'>
            One flow clinics can understand in minutes.
          </h2>
          <p className='mt-4 text-sm leading-6 text-[#676d67]'>
            The product is designed around the daily path of care, not around scattered modules.
          </p>
        </div>

        <div className='grid gap-2'>
          {workflow.map((item, index) => (
            <div
              key={item}
              className='flex items-center gap-4 rounded-xl border border-[#e7e3db] bg-white p-4'
            >
              <span className='flex size-8 items-center justify-center rounded-lg bg-[#eef3ec] text-sm font-semibold text-[#455340]'>
                {index + 1}
              </span>
              <span className='text-sm font-medium text-[#1f2420]'>{item}</span>
            </div>
          ))}
        </div>
      </section>

      <section className='border-t border-[#e7e3db] bg-[#f4f1eb]'>
        <div className='mx-auto flex max-w-6xl flex-col gap-5 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8'>
          <div>
            <h2 className='text-lg font-semibold text-[#1f2420]'>Ready to enter the workspace?</h2>
            <p className='mt-2 max-w-2xl text-sm leading-6 text-[#676d67]'>
              Login to continue to the clinical dashboard, documents, patient timelines, and portal tools.
            </p>
          </div>
          <Button asChild size='lg' className='bg-[#1f2420] text-white hover:bg-[#353a35]'>
            <Link href='/login'>Continue to login</Link>
          </Button>
        </div>
      </section>
    </main>
  );
}
