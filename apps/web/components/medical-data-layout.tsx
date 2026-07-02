'use client';

import { useCurrentMember } from '@/features/member/use-current-member';
import { useI18n } from '@/locales/client';
import { Button } from '@repo/ui/components/button';
import { cn } from '@repo/ui/lib/utils';
import {
  Activity,
  CalendarDays,
  ClipboardList,
  FileStack,
  FlaskConical,
  FolderKanban,
  LayoutDashboard,
  Pill,
  Stethoscope,
  UserRound,
  Watch
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PropsWithChildren } from 'react';

export const MedicalDataLayout = ({ children }: PropsWithChildren) => {
  const t = useI18n();
  const pathname = usePathname();
  const currentMemberQuery = useCurrentMember();

  const links: { href: string; label: string; icon: LucideIcon; detail: string }[] = [
    {
      href: `/medical-data`,
      label: t('medicalDataLayout.tabs.general'),
      icon: LayoutDashboard,
      detail: 'Role workspace'
    },
    {
      href: `/medical-data/timeline`,
      label: 'Timeline',
      icon: FileStack,
      detail: 'Evidence graph'
    },
    {
      href: `/medical-data/consultations`,
      label: 'Consultations',
      icon: Stethoscope,
      detail: 'Clinical sessions'
    },
    {
      href: `/medical-data/specialty-forms`,
      label: 'Specialty forms',
      icon: ClipboardList,
      detail: 'Workflow packs'
    },
    {
      href: `/medical-data/laboratory`,
      label: 'Laboratory',
      icon: FlaskConical,
      detail: 'Results review'
    },
    {
      href: `/medical-data/prescriptions`,
      label: 'Prescriptions',
      icon: Pill,
      detail: 'Medication safety'
    },
    {
      href: `/medical-data/device-imports`,
      label: 'Device imports',
      icon: FolderKanban,
      detail: 'Review queue'
    },
    {
      href: `/medical-data/wearables`,
      label: 'Wearables',
      icon: Watch,
      detail: 'Patient signals'
    },
    {
      href: `/medical-data/diagnosis`,
      label: t('medicalDataLayout.tabs.diagnosis'),
      icon: Activity,
      detail: 'Problem list'
    },
    {
      href: `/medical-data/doctors`,
      label: t('medicalDataLayout.tabs.doctors'),
      icon: UserRound,
      detail: 'Care team'
    },
    {
      href: `/medical-data/appointments`,
      label: t('medicalDataLayout.tabs.appointments'),
      icon: CalendarDays,
      detail: 'Visit schedule'
    }
  ];

  const fullPathName = pathname.includes('/fr/') ? pathname.replace('/fr/', '/') : pathname;
  const currentLink =
    links
      .filter(({ href }) => fullPathName.startsWith(href))
      .sort((a, b) => b.href.length - a.href.length)[0] ?? links[0];

  if (currentMemberQuery.data?.clinicRole === 'PATIENT') {
    return (
      <section className='rounded-lg border border-border bg-card p-6 shadow-sm'>
        <div className='max-w-2xl'>
          <div className='text-lg font-semibold'>Patient dashboard is available in the portal</div>
          <p className='mt-2 text-sm text-muted-foreground'>
            Medical-data workbenches are for clinic staff. Patient, family, and medical assistant users can review shared
            documents, appointments, health summaries, invoices, and helper access from the patient portal.
          </p>
          <Button asChild className='mt-4'>
            <Link href='/portal'>Open patient portal</Link>
          </Button>
        </div>
      </section>
    );
  }

  return (
    <div className='grid h-full w-full gap-5 lg:grid-cols-[230px_minmax(0,1fr)]'>
      <aside className='lg:sticky lg:top-4 lg:self-start'>
        <nav
          aria-label='Medical data navigation'
          className='overflow-hidden rounded-lg border border-border bg-card p-1 shadow-sm lg:p-2'
        >
          <div className='overflow-x-auto lg:overflow-visible [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
            <div className='flex min-w-max gap-1 lg:min-w-0 lg:flex-col'>
              {links.map(({ href, label, detail, icon: Icon }) => {
                const active = currentLink?.href === href;

                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors lg:w-full',
                      active
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    )}
                  >
                    <Icon className='size-4 shrink-0' aria-hidden='true' />
                    <span className='min-w-0'>
                      <span className='block truncate font-medium'>{label}</span>
                      <span className={cn('hidden truncate text-xs lg:block', active ? 'text-primary-foreground/75' : 'text-muted-foreground')}>
                        {detail}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>
      </aside>
      <div className='min-w-0'>{children as React.ReactNode}</div>
    </div>
  );
};
