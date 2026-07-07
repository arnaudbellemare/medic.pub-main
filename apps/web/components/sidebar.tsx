import { ProfileAvatar } from '../features/profile/profile-avatar';
import { ProfileNavigation } from '../features/profile/profile-navigation';
import { useCurrentProfile } from '../features/profile/use-current-profile';
import { GlobalSearch } from './global-search';
import { useCurrentUser } from '@/features/auth/use-current-user';
import { useCurrentMember } from '@/features/member/use-current-member';
import { canAccessDemoModule } from '@/features/workflows/demo-role-matrix';
import { getActiveDemoMember, isDemoSessionActive } from '@/lib/demo-auth';
import { useI18n } from '@/locales/client';
import {
  Bars3Icon,
  Cog6ToothIcon as Cog6ToothIconOutline,
  ComputerDesktopIcon as ComputerDesktopIconOutline,
  DocumentTextIcon as DocumentTextIconOutline,
  HomeIcon as HomeIconOutline,
  InboxStackIcon as InboxStackIconOutline,
  PresentationChartLineIcon as PresentationChartLineIconOutline,
  ShieldCheckIcon as ShieldCheckIconOutline,
  ShoppingBagIcon as ShoppingBagIconOutline,
  UserGroupIcon as UserGroupIconOutline,
  UserIcon as UserIconOutline,
  XMarkIcon
} from '@heroicons/react/24/outline';
import {
  Cog6ToothIcon as Cog6ToothIconSolid,
  ComputerDesktopIcon as ComputerDesktopIconSolid,
  DocumentTextIcon as DocumentTextIconSolid,
  HomeIcon as HomeIconSolid,
  InboxStackIcon as InboxStackIconSolid,
  PresentationChartLineIcon as PresentationChartLineIconSolid,
  ShieldCheckIcon as ShieldCheckIconSolid,
  ShoppingBagIcon as ShoppingBagIconSolid,
  UserGroupIcon as UserGroupIconSolid,
  UserIcon as UserIconSolid
} from '@heroicons/react/24/solid';
import { Logo } from '@repo/ui/components/logo';
import { H4 } from '@repo/ui/components/typography';
import { useIsMobile } from '@repo/ui/hooks/use-is-mobile';
import { cn } from '@repo/ui/lib/utils';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bed,
  Building,
  Building2,
  CalendarClock,
  ClipboardList,
  CreditCard,
  Droplets,
  FileStack,
  FlaskConical,
  MessageCircle,
  Monitor,
  PackageCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Pill,
  PlugZap,
  RadioTower,
  Recycle,
  Salad,
  Search,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Stethoscope,
  Syringe,
  DoorOpen,
  UserCog,
  Watch,
  Wrench
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ReactNode, useEffect, useMemo, useState } from 'react';
import type { Member } from '@repo/database/schema';

type MenuItem = {
  name: string;
  href: string;
  icon: ReactNode | ((isActive: boolean) => ReactNode);
  hidden?: boolean;
};

type MenuSection = {
  title: string;
  items: MenuItem[];
};

export const Sidebar = () => {
  const t = useI18n();
  const pathname = usePathname();
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  const isMobile = useIsMobile();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isDesktopCollapsed, setIsDesktopCollapsed] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [demoMember, setDemoMember] = useState<Member | null>(null);
  const currentProfileQuery = useCurrentProfile();
  const userQuery = useCurrentUser();
  const currentMemberQuery = useCurrentMember();
  const currentMember = isMounted ? demoMember ?? currentMemberQuery.data : undefined;
  const isPatientRole = currentMember?.clinicRole === 'PATIENT';
  const isMemberReady = Boolean(currentMember);
  const homeHref = isPatientRole ? '/portal' : '/dashboard';
  const canUsePublicAccessScreens = Boolean(
    currentMember?.clinicRole && ['ADMIN', 'FINANCE', 'RECEPTIONIST', 'NURSE'].includes(currentMember.clinicRole)
  );

  useEffect(() => {
    setIsMounted(true);

    const savedState = window.localStorage.getItem('medicpub-sidebar-collapsed');

    if (savedState) {
      setIsDesktopCollapsed(savedState === 'true');
    }

    if (isDemoSessionActive()) {
      setDemoMember(getActiveDemoMember());
    }
  }, []);

  const toggleDesktopSidebar = () => {
    setIsDesktopCollapsed((current) => {
      const next = !current;

      window.localStorage.setItem('medicpub-sidebar-collapsed', String(next));
      return next;
    });
  };

  const menuSections: MenuSection[] = useMemo(() => {
    const sections: MenuSection[] = [
      {
        title: t('sidebar.sections.general'),
        items: [
          {
            name: t('sidebar.items.dashboard'),
            href: homeHref,
            hidden: !isMemberReady,
            icon: (isActive: boolean) =>
              isActive ? (
                <HomeIconSolid className='text-primary h-5 w-5' />
              ) : (
                <HomeIconOutline className='text-primary h-5 w-5' />
              )
          },
          {
            name: 'Clinical inbox',
            href: '/clinical-inbox',
            hidden:
              !isMemberReady ||
              isPatientRole ||
              currentMember?.documentAccessLevel === 'NONE' &&
              currentMember?.diagnosisAccessLevel === 'NONE' &&
              currentMember?.appointmentAccessLevel === 'NONE' &&
              currentMember?.profileAccessLevel === 'NONE',
            icon: (isActive: boolean) =>
              isActive ? (
                <InboxStackIconSolid className='text-primary h-5 w-5' />
              ) : (
                <InboxStackIconOutline className='text-primary h-5 w-5' />
              )
          },
          {
            name: 'Surveillance',
            href: '/surveillance',
            hidden:
              !isMemberReady ||
              isPatientRole ||
              !currentMember?.clinicRole ||
              !['ADMIN', 'DOCTOR', 'NURSE', 'FINANCE', 'STOCK_MANAGER', 'TECHNICIAN'].includes(
                currentMember.clinicRole
              ),
            icon: (isActive: boolean) =>
              isActive ? (
                <PresentationChartLineIconSolid className='text-primary h-5 w-5' />
              ) : (
                <PresentationChartLineIconOutline className='text-primary h-5 w-5' />
              )
          },
          {
            name: 'Dashboards / stats',
            href: '/stats',
            hidden: !isMemberReady || isPatientRole || !canAccessDemoModule(currentMember?.clinicRole, 'stats'),
            icon: () => <BarChart3 className='text-primary h-5 w-5' />
          },
          {
            name: 'Operations',
            href: '/operations',
            hidden:
              !isMemberReady ||
              isPatientRole ||
              !currentMember?.clinicRole ||
              !['ADMIN', 'DOCTOR', 'NURSE', 'FINANCE', 'STOCK_MANAGER', 'TECHNICIAN', 'RECEPTIONIST'].includes(
                currentMember.clinicRole
              ),
            icon: (isActive: boolean) =>
              isActive ? (
                <ComputerDesktopIconSolid className='text-primary h-5 w-5' />
              ) : (
                <ComputerDesktopIconOutline className='text-primary h-5 w-5' />
              )
          },
          {
            name: 'Admissions / ADT',
            href: '/admissions',
            hidden: !isMemberReady || isPatientRole || !canAccessDemoModule(currentMember?.clinicRole, 'admissions'),
            icon: () => <ClipboardList className='text-primary h-5 w-5' />
          },
          {
            name: 'Bed management',
            href: '/beds',
            hidden: !isMemberReady || isPatientRole || !canAccessDemoModule(currentMember?.clinicRole, 'lits'),
            icon: () => <Bed className='text-primary h-5 w-5' />
          },
          {
            name: 'Emergency / triage',
            href: '/emergency-triage',
            hidden: !isMemberReady || isPatientRole || !canAccessDemoModule(currentMember?.clinicRole, 'urgences'),
            icon: () => <Activity className='text-primary h-5 w-5' />
          },
          {
            name: 'OR planning',
            href: '/or-planning',
            hidden: !isMemberReady || isPatientRole || !canAccessDemoModule(currentMember?.clinicRole, 'bloc'),
            icon: () => <Syringe className='text-primary h-5 w-5' />
          },
          {
            name: 'Discharge',
            href: '/discharge',
            hidden: !isMemberReady || isPatientRole || !canAccessDemoModule(currentMember?.clinicRole, 'sortie'),
            icon: () => <DoorOpen className='text-primary h-5 w-5' />
          },
          {
            name: "Salle d'attente",
            href: '/waiting-room',
            hidden: !isMemberReady || isPatientRole || !canUsePublicAccessScreens,
            icon: () => <Monitor className='text-primary h-5 w-5' />
          },
          {
            name: 'Borne',
            href: '/kiosk',
            hidden: !isMemberReady || isPatientRole || !canUsePublicAccessScreens,
            icon: () => <Smartphone className='text-primary h-5 w-5' />
          }
        ]
      },
      {
        title: t('sidebar.sections.healthData'),
        items: [
          {
            name: t('sidebar.items.documents'),
            hidden: !isMemberReady || currentMember?.documentAccessLevel === 'NONE',
            href: '/documents',
            icon: (isActive: boolean) =>
              isActive ? (
                <DocumentTextIconSolid className='text-primary h-5 w-5' />
              ) : (
                <DocumentTextIconOutline className='text-primary h-5 w-5' />
              )
          },
          {
            name: t('sidebar.items.medicalData'),
            href: '/medical-data',
            hidden:
              !isMemberReady ||
              isPatientRole ||
              currentMember?.diagnosisAccessLevel === 'NONE' &&
              currentMember?.doctorAccessLevel === 'NONE' &&
              currentMember?.appointmentAccessLevel === 'NONE',
            icon: (isActive: boolean) =>
              isActive ? (
                <ComputerDesktopIconSolid className='text-primary h-5 w-5' />
              ) : (
                <ComputerDesktopIconOutline className='text-primary h-5 w-5' />
              )
          },
          {
            name: 'Consultations',
            href: '/medical-data/consultations',
            hidden: !isMemberReady || isPatientRole || currentMember?.diagnosisAccessLevel === 'NONE',
            icon: () => <Stethoscope className='text-primary h-5 w-5' />
          },
          {
            name: 'Appointments',
            href: '/medical-data/appointments',
            hidden: !isMemberReady || isPatientRole || currentMember?.appointmentAccessLevel === 'NONE',
            icon: () => <CalendarClock className='text-primary h-5 w-5' />
          },
          {
            name: 'Specialty forms',
            href: '/medical-data/specialty-forms',
            hidden: !isMemberReady || isPatientRole || currentMember?.diagnosisAccessLevel === 'NONE',
            icon: () => <ClipboardList className='text-primary h-5 w-5' />
          },
          {
            name: 'Sessions / treatments',
            href: '/sessions-treatments',
            hidden: !isMemberReady || isPatientRole || !canAccessDemoModule(currentMember?.clinicRole, 'seances'),
            icon: () => <Stethoscope className='text-primary h-5 w-5' />
          },
          {
            name: 'Forms / protocols',
            href: '/forms-protocols',
            hidden: !isMemberReady || isPatientRole || !canAccessDemoModule(currentMember?.clinicRole, 'formulaires'),
            icon: () => <ClipboardList className='text-primary h-5 w-5' />
          },
          {
            name: 'Laboratory',
            href: '/medical-data/laboratory',
            hidden:
              !isMemberReady ||
              isPatientRole ||
              (currentMember?.documentAccessLevel === 'NONE' && currentMember?.diagnosisAccessLevel === 'NONE'),
            icon: () => <FlaskConical className='text-primary h-5 w-5' />
          },
          {
            name: 'Radiology / PACS',
            href: '/radiology-pacs',
            hidden: !isMemberReady || isPatientRole || !canAccessDemoModule(currentMember?.clinicRole, 'radiologie'),
            icon: () => <RadioTower className='text-primary h-5 w-5' />
          },
          {
            name: 'Prescriptions',
            href: '/medical-data/prescriptions',
            hidden: !isMemberReady || isPatientRole || currentMember?.diagnosisAccessLevel === 'NONE',
            icon: () => <Pill className='text-primary h-5 w-5' />
          },
          {
            name: 'Blood bank',
            href: '/blood-bank',
            hidden: !isMemberReady || isPatientRole || !canAccessDemoModule(currentMember?.clinicRole, 'sang'),
            icon: () => <Droplets className='text-primary h-5 w-5' />
          },
          {
            name: 'Sterilization',
            href: '/sterilization',
            hidden: !isMemberReady || isPatientRole || !canAccessDemoModule(currentMember?.clinicRole, 'sterilisation'),
            icon: () => <Recycle className='text-primary h-5 w-5' />
          },
          {
            name: 'Nutrition / meals',
            href: '/nutrition',
            hidden: !isMemberReady || isPatientRole || !canAccessDemoModule(currentMember?.clinicRole, 'nutrition'),
            icon: () => <Salad className='text-primary h-5 w-5' />
          },
          {
            name: 'Biomedical',
            href: '/biomedical',
            hidden: !isMemberReady || isPatientRole || !canAccessDemoModule(currentMember?.clinicRole, 'biomedical'),
            icon: () => <Wrench className='text-primary h-5 w-5' />
          },
          {
            name: 'Device imports',
            href: '/medical-data/device-imports',
            hidden: !isMemberReady || isPatientRole || currentMember?.profileAccessLevel === 'NONE',
            icon: () => <RadioTower className='text-primary h-5 w-5' />
          },
          {
            name: 'Timeline',
            href: '/medical-data/timeline',
            hidden: !isMemberReady || isPatientRole || currentMember?.profileAccessLevel === 'NONE',
            icon: () => <FileStack className='text-primary h-5 w-5' />
          },
          {
            name: 'Patient signals',
            href: '/medical-data/wearables',
            hidden: !isMemberReady || isPatientRole || currentMember?.profileAccessLevel === 'NONE',
            icon: () => <Activity className='text-primary h-5 w-5' />
          },
          {
            name: 'Vitals monitoring',
            href: '/vitals-monitoring',
            hidden: !isMemberReady || isPatientRole || !canAccessDemoModule(currentMember?.clinicRole, 'vitals'),
            icon: () => <Activity className='text-primary h-5 w-5' />
          },
          {
            name: 'Patient portal',
            href: '/portal',
            hidden: !isMemberReady || currentMember?.profileAccessLevel === 'NONE',
            icon: (isActive: boolean) =>
              isActive ? (
                <InboxStackIconSolid className='text-primary h-5 w-5' />
              ) : (
                <InboxStackIconOutline className='text-primary h-5 w-5' />
              )
          },
          {
            name: 'Wearables',
            href: '/portal/wearables',
            hidden: !isPatientRole || currentMember?.profileAccessLevel === 'NONE',
            icon: () => <Watch className='text-primary h-5 w-5' />
          },
          {
            name: 'AI activity',
            href: '/portal/ai-activity',
            hidden: !isPatientRole || currentMember?.profileAccessLevel === 'NONE',
            icon: () => <Sparkles className='text-primary h-5 w-5' />
          },
          {
            name: 'Security & privacy',
            href: '/portal/security',
            hidden: !isPatientRole || currentMember?.profileAccessLevel === 'NONE',
            icon: () => <ShieldCheck className='text-primary h-5 w-5' />
          },
          {
            name: 'Access log',
            href: '/audit-access-log',
            hidden: !isMemberReady || (isPatientRole ? currentMember?.profileAccessLevel === 'NONE' : !canAccessDemoModule(currentMember?.clinicRole, 'audit')),
            icon: () => <Activity className='text-primary h-5 w-5' />
          },
          {
            name: 'Patient bills',
            href: '/portal/bills',
            hidden: !isMemberReady || currentMember?.profileAccessLevel === 'NONE',
            icon: () => <CreditCard className='text-primary h-5 w-5' />
          },
          {
            name: 'Messages',
            href: '/portal/messages',
            hidden: !isMemberReady || currentMember?.profileAccessLevel === 'NONE',
            icon: () => <MessageCircle className='text-primary h-5 w-5' />
          },
          {
            name: 'Stock / pharmacy',
            href: '/stock-pharmacy',
            hidden:
              !isMemberReady ||
              isPatientRole ||
              (!canAccessDemoModule(currentMember?.clinicRole, 'pharmacie') &&
                !canAccessDemoModule(currentMember?.clinicRole, 'inventaire')),
            icon: (isActive: boolean) =>
              isActive ? (
                <ShoppingBagIconSolid className='text-primary h-5 w-5' />
              ) : (
                <ShoppingBagIconOutline className='text-primary h-5 w-5' />
              )
          },
          {
            name: 'Inventory / supply',
            href: '/inventory-supply',
            hidden: !isMemberReady || isPatientRole || !canAccessDemoModule(currentMember?.clinicRole, 'inventaire'),
            icon: () => <PackageCheck className='text-primary h-5 w-5' />
          },
          {
            name: 'Implementation roadmap',
            href: '/implementation-roadmap',
            hidden:
              !isMemberReady ||
              isPatientRole ||
              !currentMember?.clinicRole ||
              !['ADMIN', 'FINANCE', 'STOCK_MANAGER', 'RECEPTIONIST'].includes(currentMember.clinicRole),
            icon: () => <ClipboardList className='text-primary h-5 w-5' />
          },
          {
            name: 'Billing / Odoo',
            href: '/billing-odoo',
            hidden:
              !isMemberReady || isPatientRole || !canAccessDemoModule(currentMember?.clinicRole, 'facturation'),
            icon: (isActive: boolean) =>
              isActive ? (
                <PresentationChartLineIconSolid className='text-primary h-5 w-5' />
              ) : (
                <PresentationChartLineIconOutline className='text-primary h-5 w-5' />
              )
          },
          {
            name: 'Insurance',
            href: '/insurance',
            hidden: !isMemberReady || isPatientRole || !canAccessDemoModule(currentMember?.clinicRole, 'assurance'),
            icon: () => <ShieldCheck className='text-primary h-5 w-5' />
          },
          {
            name: 'Quality / incidents',
            href: '/quality-incidents',
            hidden: !isMemberReady || isPatientRole || !canAccessDemoModule(currentMember?.clinicRole, 'qualite'),
            icon: () => <AlertTriangle className='text-primary h-5 w-5' />
          },
          {
            name: 'HR / payroll',
            href: '/hr-payroll',
            hidden: !isMemberReady || isPatientRole || !canAccessDemoModule(currentMember?.clinicRole, 'rh'),
            icon: () => <UserCog className='text-primary h-5 w-5' />
          },
          {
            name: 'Purchasing',
            href: '/purchasing',
            hidden: !isMemberReady || isPatientRole || !canAccessDemoModule(currentMember?.clinicRole, 'achats'),
            icon: () => <ShoppingCart className='text-primary h-5 w-5' />
          },
          {
            name: 'Multi-facility',
            href: '/multi-facility',
            hidden: !isMemberReady || isPatientRole || !canAccessDemoModule(currentMember?.clinicRole, 'multisite'),
            icon: () => <Building2 className='text-primary h-5 w-5' />
          },
          {
            name: 'Integrations',
            href: '/integrations',
            hidden: !isMemberReady || isPatientRole || !canAccessDemoModule(currentMember?.clinicRole, 'integrations'),
            icon: () => <PlugZap className='text-primary h-5 w-5' />
          },
          {
            name: 'Facility setup',
            href: '/facility-setup',
            hidden: !isMemberReady || isPatientRole || !canAccessDemoModule(currentMember?.clinicRole, 'etablissement'),
            icon: () => <Building className='text-primary h-5 w-5' />
          },
          {
            name: 'Roles / permissions',
            href: '/roles-permissions',
            hidden: !isMemberReady || isPatientRole || !canAccessDemoModule(currentMember?.clinicRole, 'roles'),
            icon: () => <ShieldCheck className='text-primary h-5 w-5' />
          }
        ]
      },
      {
        title: t('sidebar.sections.profile'),
        items: [
          {
            name: t('sidebar.items.members'),
            href: '/members',
            hidden: !isMemberReady || currentMember?.memberAccessLevel === 'NONE',
            icon: (isActive: boolean) =>
              isActive ? (
                <UserGroupIconSolid className='text-primary h-5 w-5' />
              ) : (
                <UserGroupIconOutline className='text-primary h-5 w-5' />
              )
          },
          {
            name: t('sidebar.items.history'),
            href: '/history',
            hidden: !isMemberReady || currentMember?.historyAccessLevel === 'NONE',
            icon: (isActive: boolean) =>
              isActive ? (
                <ShieldCheckIconSolid className='text-primary h-5 w-5' />
              ) : (
                <ShieldCheckIconOutline className='text-primary h-5 w-5' />
              )
          },
          {
            name: t('sidebar.items.settings'),
            href: '/settings',
            hidden: !isMemberReady || currentMember?.profileAccessLevel === 'NONE',
            icon: (isActive: boolean) =>
              isActive ? (
                <Cog6ToothIconSolid className='text-primary h-5 w-5' />
              ) : (
                <Cog6ToothIconOutline className='text-primary h-5 w-5' />
              )
          }
        ]
      }
    ];

    if (!isPatientRole && userQuery.data?.role === 'ADMIN') {
      sections.push({
        title: t('sidebar.sections.admin'),
        items: [
          {
            name: t('sidebar.items.users'),
            href: '/admin/users',
            icon: (isActive: boolean) =>
              isActive ? (
                <UserIconSolid className='text-primary h-5 w-5' />
              ) : (
                <UserIconOutline className='text-primary h-5 w-5' />
              )
          },
          {
            name: t('sidebar.items.diagnosis'),
            href: '/admin/diagnosis',
            icon: (isActive: boolean) =>
              isActive ? (
                <ShieldCheckIconSolid className='text-primary h-5 w-5' />
              ) : (
                <ShieldCheckIconOutline className='text-primary h-5 w-5' />
              )
          }
        ]
      });
    }
    return sections;
  }, [homeHref, isPatientRole, isMemberReady, canUsePublicAccessScreens, userQuery.data?.role, currentMember, t]);

  const normalizedPathname = pathname.includes('/fr/') ? pathname.replace('/fr/', '/') : pathname;

  // Logique pour déterminer l'élément actuel avec la même approche que dans tabs.tsx
  const currentMenuItem = useMemo(() => {
    const allItems = menuSections.flatMap((section) => section.items);
    const matchingItems = allItems.filter(({ href }) => normalizedPathname.startsWith(href));

    if (matchingItems.length === 1) {
      return matchingItems[0];
    }

    if (matchingItems.length > 1) {
      return matchingItems.sort((a, b) => b.href.length - a.href.length)[0];
    }

    return allItems[0]; // Par défaut, retourne le premier élément
  }, [menuSections, normalizedPathname]);

  const mobilePrimaryTabs = isPatientRole
    ? [
        {
          name: 'Home',
          href: '/portal',
          icon: <HomeIconOutline aria-hidden='true' className='h-5 w-5' />
        },
        {
          name: 'RDV',
          href: '/medical-data/appointments',
          icon: <CalendarClock aria-hidden='true' className='h-5 w-5' />
        },
        {
          name: 'Results',
          href: '/documents',
          icon: <DocumentTextIconOutline aria-hidden='true' className='h-5 w-5' />
        },
        {
          name: 'Messages',
          href: '/portal/messages',
          icon: <MessageCircle aria-hidden='true' className='h-5 w-5' />
        }
      ]
    : [
        {
          name: 'Home',
          href: '/dashboard',
          icon: <HomeIconOutline aria-hidden='true' className='h-5 w-5' />
        },
        {
          name: 'Patients',
          href: '/profiles',
          icon: <UserGroupIconOutline aria-hidden='true' className='h-5 w-5' />
        },
        {
          name: 'Agenda',
          href: '/medical-data/appointments',
          icon: <CalendarClock aria-hidden='true' className='h-5 w-5' />
        },
        {
          name: 'Alerts',
          href: '/clinical-inbox',
          icon: <InboxStackIconOutline aria-hidden='true' className='h-5 w-5' />
        }
      ];

  const isMobileTabActive = (href: string) => {
    if (href === '/dashboard' || href === '/portal') {
      return normalizedPathname === href;
    }

    return normalizedPathname.startsWith(href);
  };

  const renderSidebarContent = () => (
    <div className='flex w-full flex-col gap-6'>
      {!isMobile && (
        <Link href={homeHref} className='flex w-full items-center gap-3 rounded-md px-1 py-1 transition-colors hover:bg-sidebar-accent'>
          <div className='flex size-10 items-center justify-center rounded-lg bg-foreground text-background shadow-sm'>
            <Logo size={26} />
          </div>
          <div className='min-w-0'>
            <H4 className='truncate text-sm font-semibold leading-5'>Medic.pub</H4>
            <div className='truncate text-xs text-muted-foreground'>Clinical workspace</div>
          </div>
        </Link>
      )}

      <GlobalSearch />

      <div className='flex flex-col gap-5'>
        {menuSections.map((section, sectionIndex) => (
          <div key={sectionIndex} className='flex flex-col gap-2'>
            <span className='px-2 text-xs font-semibold text-muted-foreground/85'>
              {section.title}
            </span>
            <div className='flex flex-col gap-1'>
              {section.items.map((item, itemIndex) => {
                const isActive = currentMenuItem?.href === item.href;
                const isHovered = hoveredItem === item.href;

                if (item.hidden) {
                  return null;
                }

                return (
                  <Link
                    key={itemIndex}
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-3 rounded-md border border-transparent px-3 py-2 text-sm transition-[background,border-color,color] hover:bg-sidebar-accent',
                      isActive && 'bg-sidebar-accent text-foreground'
                    )}
                    onMouseEnter={() => setHoveredItem(item.href)}
                    onMouseLeave={() => setHoveredItem(null)}
                    onClick={() => isMobile && setIsMobileMenuOpen(false)}
                  >
                    {typeof item.icon === 'function' ? item.icon(isActive || isHovered) : item.icon}
                    <span className='font-medium text-foreground'>{item.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  // Mobile header
  if (isMobile) {
    return (
      <>
        <div className='fixed left-0 right-0 top-0 z-30 flex items-center justify-between border-b border-border bg-card p-4 shadow-sm'>
          <Link href={homeHref} className='flex items-center gap-2'>
            <Logo size={28} />
            <H4 className='font-semibold'>Medic.pub</H4>
          </Link>

          <div className='flex items-center gap-4'>
            {currentProfileQuery.data && <ProfileAvatar profile={currentProfileQuery.data} />}
            <button
              type='button'
              aria-label='Open navigation menu'
              aria-controls='mobile-sidebar-menu'
              aria-expanded={isMobileMenuOpen}
              onClick={() => setIsMobileMenuOpen(true)}
              className='cursor-pointer rounded-lg p-1.5 text-muted-foreground hover:bg-muted'
            >
              <Bars3Icon aria-hidden='true' className='h-6 w-6' />
            </button>
          </div>
        </div>
        {isMobileMenuOpen && (
          <div
            id='mobile-sidebar-menu'
            role='dialog'
            aria-modal='true'
            aria-label='Navigation menu'
            className='fixed inset-0 z-40 flex flex-col bg-background p-4'
          >
            <div className='mb-6 flex items-center justify-between'>
              <Link href={homeHref} className='flex items-center gap-2'>
                <Logo size={28} />
                <H4 className='font-semibold'>Medic.pub</H4>
              </Link>

              <div className='flex items-center gap-4'>
                {currentProfileQuery.data && <ProfileAvatar profile={currentProfileQuery.data} />}
                <button
                  type='button'
                  aria-label='Close navigation menu'
                  onClick={() => setIsMobileMenuOpen(false)}
                  className='cursor-pointer rounded-lg p-1.5 text-muted-foreground hover:bg-muted'
                >
                  <XMarkIcon aria-hidden='true' className='h-6 w-6' />
                </button>
              </div>
            </div>

            <div className='flex min-h-0 flex-grow flex-col justify-between overflow-y-auto pb-4'>
              {renderSidebarContent()}
              <div className='mt-auto w-full'>
                <ProfileNavigation />
              </div>
            </div>
          </div>
        )}
        <nav
          aria-label='Primary mobile navigation'
          className='fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 px-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] pt-2 shadow-[0_-12px_28px_rgba(15,23,42,0.08)] backdrop-blur md:hidden'
        >
          <div className='mx-auto grid max-w-lg grid-cols-5 gap-1'>
            {mobilePrimaryTabs.map((tab) => {
              const isActive = isMobileTabActive(tab.href);

              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'flex min-w-0 flex-col items-center justify-center rounded-md px-1 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
                    isActive && 'bg-primary/10 text-primary'
                  )}
                >
                  <span className='flex size-7 items-center justify-center'>{tab.icon}</span>
                  <span className='mt-0.5 max-w-full truncate'>{tab.name}</span>
                </Link>
              );
            })}

            <button
              type='button'
              aria-label='Open module search hub'
              aria-controls='mobile-sidebar-menu'
              aria-expanded={isMobileMenuOpen}
              onClick={() => setIsMobileMenuOpen(true)}
              className='flex min-w-0 flex-col items-center justify-center rounded-md px-1 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring'
            >
              <span className='flex size-7 items-center justify-center'>
                <Search aria-hidden='true' className='h-5 w-5' />
              </span>
              <span className='mt-0.5 max-w-full truncate'>Hub</span>
            </button>
          </div>
        </nav>
        <div className='block h-16 w-full md:hidden'></div> {/* Spacer to prevent content from going under header */}
      </>
    );
  }

  // Desktop sidebar
  return (
    <div
      className={cn(
        'hidden shrink-0 flex-col justify-between border-r border-sidebar-border bg-sidebar transition-[width,padding] duration-200 ease-out md:flex',
        isDesktopCollapsed ? 'w-[72px] p-3' : 'w-[300px] p-3'
      )}
      data-sidebar-collapsed={isDesktopCollapsed}
    >
      <div className={cn('flex flex-col', isDesktopCollapsed ? 'gap-4' : 'gap-6')}>
        <div
          className={cn(
            'flex w-full items-center gap-3 px-1',
            isDesktopCollapsed ? 'justify-center px-0' : 'justify-between'
          )}
        >
          {!isDesktopCollapsed ? (
            <div className='flex min-w-0 items-center gap-3'>
              <div className='flex size-10 shrink-0 items-center justify-center rounded-lg bg-foreground text-background shadow-sm'>
                <Logo size={26} />
              </div>
              <div className='min-w-0'>
                <H4 className='truncate text-sm font-semibold leading-5'>Medic.pub</H4>
                <div className='truncate text-xs text-muted-foreground'>Organization</div>
              </div>
            </div>
          ) : null}
          <button
            type='button'
            aria-label={isDesktopCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={isDesktopCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-pressed={isDesktopCollapsed}
            onClick={toggleDesktopSidebar}
            className={cn(
              'flex size-8 shrink-0 items-center justify-center rounded-md border border-transparent bg-sidebar text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
              isDesktopCollapsed && 'bg-card shadow-sm'
            )}
          >
            {isDesktopCollapsed ? <PanelLeftOpen className='size-4' /> : <PanelLeftClose className='size-4' />}
          </button>
        </div>

        {!isDesktopCollapsed ? <GlobalSearch /> : null}

        <div className={cn('flex flex-col', isDesktopCollapsed ? 'gap-3' : 'gap-5')}>
          {menuSections.map((section, sectionIndex) => (
            <div key={sectionIndex} className={cn('flex flex-col', isDesktopCollapsed ? 'gap-1' : 'gap-2')}>
              <span
                className={cn(
                  'px-2 text-xs font-semibold text-muted-foreground/85',
                  isDesktopCollapsed && 'sr-only'
                )}
              >
                {section.title}
              </span>
              <div className='flex flex-col gap-1'>
                {section.items.map((item, itemIndex) => {
                  const isActive = currentMenuItem?.href === item.href;
                  const isHovered = hoveredItem === item.href;

                  if (item.hidden) {
                    return null;
                  }

                  return (
                    <Link
                      key={itemIndex}
                      href={item.href}
                      aria-current={isActive ? 'page' : undefined}
                      aria-label={isDesktopCollapsed ? item.name : undefined}
                      title={isDesktopCollapsed ? item.name : undefined}
                      className={cn(
                        'flex items-center gap-3 rounded-md border border-transparent text-sm transition-[background,border-color,color] hover:bg-sidebar-accent',
                        isDesktopCollapsed ? 'justify-center px-0 py-2.5' : 'px-3 py-2',
                        isActive && 'bg-sidebar-accent text-foreground'
                      )}
                      onMouseEnter={() => setHoveredItem(item.href)}
                      onMouseLeave={() => setHoveredItem(null)}
                    >
                      {typeof item.icon === 'function' ? item.icon(isActive || isHovered) : item.icon}
                      {!isDesktopCollapsed ? <span className='font-medium text-foreground'>{item.name}</span> : null}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className={cn(isDesktopCollapsed && 'flex justify-center')}>
        <ProfileNavigation collapsed={isDesktopCollapsed} />
      </div>
    </div>
  );
};
