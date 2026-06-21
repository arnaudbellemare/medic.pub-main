'use client';

import { ChangeLocale } from '@/components/change-locale';
import { Logo } from '@repo/ui/components/logo';
import Link from 'next/link';
import { type PropsWithChildren } from 'react';

const valueCards = [
  ['Clinic', 'Professional workflows'],
  ['Patient', 'Family and assistant access'],
  ['Evidence', 'Files, devices, audit']
];

export const AuthLayout = ({ children }: PropsWithChildren) => {
  return (
    <main className='min-h-screen bg-[#fbfaf7] text-[#1f2420]'>
      <div className='mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-6 sm:px-6 lg:px-8'>
        <header className='flex items-center justify-between'>
          <Link href='/' className='flex items-center gap-3' aria-label='Medic.pub home'>
            <Logo size={118} className='h-8 w-auto' />
          </Link>
          <Link
            href='/'
            className='rounded-md border border-[#e0dbd2] bg-white px-3 py-2 text-sm font-medium text-[#454a45] hover:bg-[#f4f1eb]'
          >
            Back to home
          </Link>
        </header>

        <section className='grid flex-1 items-center gap-10 py-10 lg:grid-cols-[0.95fr_1.05fr] lg:py-14'>
          <div className='max-w-xl'>
            <p className='text-sm font-medium text-[#6f756f]'>Secure clinical workspace</p>
            <h1 className='mt-4 text-4xl font-semibold leading-[1.06] tracking-[-0.03em] text-[#1f2420] sm:text-5xl'>
              Welcome to Medic.pub.
            </h1>
            <p className='mt-5 max-w-lg text-base leading-7 text-[#676d67]'>
              Access patient profiles, documents, appointments, timelines, and portal tools from a
              private workspace built for care teams and the people helping patients.
            </p>

            <div className='mt-8 grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3'>
              {valueCards.map(([label, detail]) => (
                <div key={label} className='rounded-xl border border-[#e7e3db] bg-white/75 p-4'>
                  <p className='text-sm text-[#7a807a]'>{label}</p>
                  <p className='mt-2 text-sm font-semibold leading-5 text-[#1f2420]'>{detail}</p>
                </div>
              ))}
            </div>
          </div>

          <div className='flex justify-center lg:justify-end'>
            <div className='w-full max-w-[460px] rounded-2xl border border-[#e0dbd2] bg-white p-5 shadow-[0_24px_80px_rgba(31,36,32,0.07)] sm:p-7'>
              {children}
            </div>
          </div>
        </section>

        <footer className='flex justify-center pb-2'>
          <ChangeLocale />
        </footer>
      </div>
    </main>
  );
};
