'use client';

import { ChangeLocale } from '@/components/change-locale';
import { useI18n } from '@/locales/client';
import { Logo } from '@repo/ui/components/logo';
import { H1, P, Small } from '@repo/ui/components/typography';
import { PropsWithChildren } from 'react';

export const AuthLayout = ({ children }: PropsWithChildren) => {
  const t = useI18n();

  return (
    <div className='grid min-h-dvh w-full bg-background md:grid-cols-[minmax(0,1fr)_minmax(440px,0.82fr)]'>
      <div className='relative hidden min-h-dvh overflow-hidden border-r border-border bg-muted/30 p-10 md:flex'>
        <div className='relative flex w-full flex-col justify-between'>
          <div className='flex items-center gap-3'>
            <div className='flex size-11 items-center justify-center rounded-lg border border-border bg-card shadow-sm'>
              <Logo size={28} />
            </div>
            <Small className='font-semibold text-foreground'>Medic.pub</Small>
          </div>

          <div className='max-w-xl space-y-5'>
            <div className='inline-flex rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-muted-foreground shadow-sm'>
              Clinical workspace
            </div>
            <H1 className='max-w-lg text-5xl font-semibold leading-tight'>{t('auth.layout.title')}</H1>
            <P className='max-w-md text-base leading-7 text-muted-foreground'>{t('auth.layout.subtitle')}</P>
          </div>

          <div className='grid max-w-xl grid-cols-3 gap-3'>
            {[
              ['Clinic', 'Professional workflows'],
              ['Patient', 'Family and assistant access'],
              ['Evidence', 'Files, devices, audit']
            ].map(([label, detail]) => (
              <div key={label} className='rounded-lg border border-border bg-card p-4 shadow-sm'>
                <Small className='font-medium text-muted-foreground'>{label}</Small>
                <div className='mt-2 text-sm font-medium leading-5 text-foreground'>{detail}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className='flex min-h-dvh w-full items-start justify-center p-5 pt-10 md:items-center md:p-10'>
        <div className='w-full max-w-xl'>
          {children as React.ReactNode}

          <div className='mt-10 flex w-full justify-center'>
            <ChangeLocale />
          </div>
        </div>
      </div>
    </div>
  );
};
