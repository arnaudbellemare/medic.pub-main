'use client';

import { ChangeLocale } from '@/components/change-locale';
import { Logo } from '@repo/ui/components/logo';
import { CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import type { PropsWithChildren } from 'react';

const valueCards = [
  ['Clinic workspace', 'Profiles, documents, timelines, and appointments'],
  ['Patient portal', 'Approved records for patients, helpers, and family'],
  ['Evidence trail', 'Source files, device data, decisions, and audit history']
] as const;

export const AuthLayout = ({ children }: PropsWithChildren) => {
  return (
    <main className='medic-entry-page medic-auth-entry'>
      <header className='medic-entry-header'>
        <Link href='/' className='medic-entry-brand' aria-label='Medic.pub home'>
          <Logo size={118} />
        </Link>
        <Link href='/' className='medic-auth-back'>
          Back to home
        </Link>
      </header>

      <section className='medic-auth-shell'>
        <div className='medic-auth-copy'>
          <p className='medic-entry-eyebrow'>Secure clinical workspace</p>
          <h1>Welcome to Medic.pub.</h1>
          <p>
            Sign in to continue to the clinic workspace or patient portal. Demo accounts are available for quick local
            testing.
          </p>

          <div className='medic-auth-values'>
            {valueCards.map(([label, detail]) => (
              <div key={label}>
                <CheckCircle2 aria-hidden='true' className='size-4' />
                <div>
                  <h2>{label}</h2>
                  <p>{detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className='medic-auth-card'>{children}</div>
      </section>

      <footer className='medic-auth-footer'>
        <ChangeLocale />
      </footer>
    </main>
  );
};

export default AuthLayout;
