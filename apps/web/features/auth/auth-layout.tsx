'use client';

import { ChangeLocale } from '@/components/change-locale';
import { useI18n } from '@/locales/client';
import { Logo } from '@repo/ui/components/logo';
import { CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import type { PropsWithChildren } from 'react';

export const AuthLayout = ({ children }: PropsWithChildren) => {
  const t = useI18n();

  const valueCards = [
    [t('auth.layout.values.clinicTitle'), t('auth.layout.values.clinicDetail')],
    [t('auth.layout.values.portalTitle'), t('auth.layout.values.portalDetail')],
    [t('auth.layout.values.evidenceTitle'), t('auth.layout.values.evidenceDetail')]
  ] as const;

  return (
    <main className='medic-entry-page medic-auth-entry'>
      <header className='medic-entry-header'>
        <Link href='/' className='medic-entry-brand' aria-label='Medic.pub home'>
          <Logo size={118} />
        </Link>
        <div className='medic-auth-header-actions'>
          <ChangeLocale />
          <Link href='/' className='medic-auth-back'>
            {t('common.backToHome')}
          </Link>
        </div>
      </header>

      <section className='medic-auth-shell'>
        <div className='medic-auth-copy'>
          <p className='medic-entry-eyebrow'>{t('auth.layout.eyebrow')}</p>
          <h1>{t('auth.layout.heading')}</h1>
          <p>{t('auth.layout.intro')}</p>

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
