'use client';

import { useAppointments } from '../appointment/use-appointments';
import { useDoctors } from '../doctor/use-doctors';
import { useDocuments } from '../document/use-documents';
import { useCurrentMember } from '../member/use-current-member';
import { dashboardRoleFromClinicRole, dashboardRolesForDemoModule, MedicDashboardRole } from '../workflows/demo-role-matrix';
import { useProfileDiagnoses } from '../profile-diagnosis/use-profile-diagnoses';
import { MedicStatusBadge } from '@/components/medic-design-system';
import { useCurrentProfile } from '@/features/profile/use-current-profile';
import { useI18n } from '@/locales/client';
import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { cn } from '@repo/ui/lib/utils';
import { format } from 'date-fns';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bed,
  Calendar,
  ClipboardList,
  CreditCard,
  DoorOpen,
  Droplets,
  FileText,
  FileUpIcon,
  FlaskConical,
  HeartPulse,
  Inbox,
  MessageCircle,
  Monitor,
  PackageCheck,
  PackageSearch,
  Pill,
  PlugZap,
  RadioTower,
  Recycle,
  ReceiptText,
  Salad,
  Search,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Smartphone,
  Stethoscope,
  Syringe,
  Users,
  UserCog,
  Watch,
  Wrench,
  Building2,
  Building
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

type DashboardRole = MedicDashboardRole;
type ViewMode = 'desktop' | 'mobile';
type RoleSnapshotMetric = { label: string; value: string; detail: string; tone?: 'red' | 'amber' | 'green' | 'blue' | 'teal' };
type RoleSnapshotFocus = { label: string; detail: string; status: string; tone?: 'red' | 'amber' | 'green' | 'blue' | 'teal' };

type RouteCard = {
  key: string;
  title: string;
  detail: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
  roles: DashboardRole[];
  hidden?: boolean;
};

const allDashboardRoles: DashboardRole[] = ['PATIENT', 'MEDECIN', 'INFIRMIER', 'GESTIONNAIRE', 'ADMIN'];
const clinicalDashboardRoles: DashboardRole[] = ['MEDECIN', 'INFIRMIER', 'ADMIN'];
const staffDashboardRoles: DashboardRole[] = ['MEDECIN', 'INFIRMIER', 'GESTIONNAIRE', 'ADMIN'];
const operationsDashboardRoles: DashboardRole[] = ['GESTIONNAIRE', 'ADMIN'];
const patientOperationsDashboardRoles: DashboardRole[] = ['PATIENT', 'GESTIONNAIRE', 'ADMIN'];
const patientDeviceDashboardRoles: DashboardRole[] = ['PATIENT', 'MEDECIN', 'INFIRMIER', 'ADMIN'];
const adminDashboardRoles: DashboardRole[] = ['ADMIN'];
const waitingRoomDashboardRoles: DashboardRole[] = ['SALLE_ATTENTE', 'GESTIONNAIRE', 'ADMIN'];
const kioskDashboardRoles: DashboardRole[] = ['BORNE', 'GESTIONNAIRE', 'ADMIN'];

const roleOptions: Array<{ id: DashboardRole; label: string; icon: LucideIcon }> = [
  { id: 'PATIENT', label: 'Patient', icon: Users },
  { id: 'MEDECIN', label: 'Medecin', icon: Stethoscope },
  { id: 'INFIRMIER', label: 'Infirmier', icon: HeartPulse },
  { id: 'GESTIONNAIRE', label: 'Gestionnaire', icon: BarChart3 },
  { id: 'ADMIN', label: 'Admin', icon: ShieldCheck },
  { id: 'SALLE_ATTENTE', label: "Salle d'attente", icon: Monitor },
  { id: 'BORNE', label: 'Borne', icon: Smartphone }
];

const priorityModuleKeysByRole: Record<DashboardRole, string[]> = {
  PATIENT: ['patient-portal', 'appointments', 'documents', 'wearables', 'patient-messages', 'security-privacy'],
  MEDECIN: ['clinical-inbox', 'profiles', 'appointments', 'consultations', 'laboratory', 'vitals-monitoring'],
  INFIRMIER: ['clinical-inbox', 'vitals-monitoring', 'bed-management', 'sessions-treatments', 'prescriptions', 'nutrition'],
  GESTIONNAIRE: ['operations', 'bed-management', 'implementation-roadmap', 'billing', 'insurance', 'purchasing'],
  ADMIN: ['roles-permissions', 'implementation-roadmap', 'integrations', 'facility-setup', 'audit-access-log', 'admin-users'],
  SALLE_ATTENTE: ['waiting-room-public', 'kiosk-public'],
  BORNE: ['kiosk-public', 'waiting-room-public']
};

const moduleGroups = [
  {
    id: 'core',
    title: 'Core workspace',
    detail: 'Patient context, documents, inbox, and daily clinical work.',
    keys: [
      'patient-portal',
      'profiles',
      'documents',
      'clinical-inbox',
      'diagnosis',
      'appointments',
      'consultations',
      'care-team',
      'timeline'
    ]
  },
  {
    id: 'clinical',
    title: 'Clinical care',
    detail: 'Treatment sessions, results, prescriptions, imaging, vitals, and device data.',
    keys: [
      'specialty-forms',
      'sessions-treatments',
      'laboratory',
      'radiology-pacs',
      'prescriptions',
      'device-imports',
      'wearables',
      'vitals-monitoring'
    ]
  },
  {
    id: 'flow',
    title: 'Patient flow',
    detail: 'Admissions, beds, triage, OR planning, discharge, waiting-room, and kiosk screens.',
    keys: [
      'operations',
      'admissions-adt',
      'bed-management',
      'emergency-triage',
      'or-planning',
      'discharge',
      'waiting-room-public',
      'kiosk-public'
    ]
  },
  {
    id: 'services',
    title: 'Hospital services',
    detail: 'Pharmacy, stock, blood bank, sterilization, nutrition, biomedical, and purchasing.',
    keys: [
      'stock',
      'inventory-supply',
      'blood-bank',
      'sterilization',
      'nutrition',
      'biomedical',
      'purchasing'
    ]
  },
  {
    id: 'governance',
    title: 'Finance and governance',
    detail: 'Billing, insurance, analytics, surveillance, quality, audit, network, roles, and setup.',
    keys: [
      'billing',
      'implementation-roadmap',
      'insurance',
      'analytics-stats',
      'surveillance',
      'quality-incidents',
      'audit-access-log',
      'forms-protocols',
      'hr-payroll',
      'multi-facility',
      'integrations',
      'facility-setup',
      'roles-permissions',
      'members',
      'history',
      'settings',
      'admin-users',
      'admin-diagnosis'
    ]
  },
  {
    id: 'portal',
    title: 'Patient portal',
    detail: 'Patient-facing bills, messages, security, helpers, and AI transparency.',
    keys: ['ai-activity', 'patient-bills', 'patient-messages', 'security-privacy']
  }
];

const roleSnapshots: Record<
  DashboardRole,
  {
    title: string;
    detail: string;
    icon: LucideIcon;
    metrics: RoleSnapshotMetric[];
    focus: RoleSnapshotFocus[];
  }
> = {
  PATIENT: {
    title: 'Patient mobile hub',
    detail: 'Personal record, appointments, results, documents, devices, access log, bills, and messages.',
    icon: Users,
    metrics: [
      { label: 'Health score', value: '78/100', detail: '+3 this week', tone: 'green' },
      { label: 'Appointments', value: '1', detail: 'Next confirmed', tone: 'blue' },
      { label: 'Messages', value: '2', detail: 'Care-team replies', tone: 'amber' },
      { label: 'Access events', value: '23', detail: '30 days', tone: 'teal' }
    ],
    focus: [
      { label: 'Wearable sharing', detail: 'Steps, HR, SpO2, sleep, BP, and activity controls.', status: 'Patient controlled', tone: 'green' },
      { label: 'Secure sharing', detail: 'Time-limited outside doctor links with SMS verification.', status: 'Audited', tone: 'blue' },
      { label: 'Bills and receipts', detail: 'Insurance state, open invoices, and downloadable receipts.', status: 'Portal', tone: 'amber' }
    ]
  },
  MEDECIN: {
    title: 'Medecin dashboard',
    detail: 'Clinical day list, alerts, results to validate, sessions in progress, and patient record shortcuts.',
    icon: Stethoscope,
    metrics: [
      { label: 'Patients today', value: '8', detail: '3 departments', tone: 'blue' },
      { label: 'Critical alerts', value: '3', detail: 'INR, sepsis, ACS', tone: 'red' },
      { label: 'Results to review', value: '6', detail: 'Lab and imaging', tone: 'amber' },
      { label: 'Sessions ongoing', value: '2', detail: 'Dialysis and chemo', tone: 'teal' }
    ],
    focus: [
      { label: '08:30 - Fatima Hadj', detail: 'Cardiology HTN follow-up with HbA1c review.', status: 'Confirmed', tone: 'green' },
      { label: '13:45 - Youcef Brahimi', detail: 'Emergency suspected ACS and positive troponin.', status: 'P1', tone: 'red' },
      { label: 'Karim Bouzid', detail: 'K+ 5.4 dialysis control after guided session.', status: 'Review', tone: 'amber' }
    ]
  },
  INFIRMIER: {
    title: 'Infirmier dashboard',
    detail: 'Care tasks, medication rounds, vitals due, handovers, ward occupancy, and escalation flags.',
    icon: HeartPulse,
    metrics: [
      { label: 'Ward patients', value: '24', detail: '2e Surgery', tone: 'blue' },
      { label: 'Meds due', value: '17', detail: '5 overdue', tone: 'red' },
      { label: 'Vitals due', value: '9', detail: 'Morning round', tone: 'amber' },
      { label: 'Handovers done', value: '12', detail: 'Shift complete', tone: 'green' }
    ],
    focus: [
      { label: 'Reda Amrani - 212', detail: 'Vitamin K IV and INR control at 14h.', status: 'Priority', tone: 'red' },
      { label: 'Fatima Hadj - 204', detail: 'Capillary glucose and oral treatment.', status: 'To do', tone: 'amber' },
      { label: 'Ward occupancy', detail: '41/56 beds occupied on surgery floor.', status: '73%', tone: 'blue' }
    ]
  },
  GESTIONNAIRE: {
    title: 'Gestionnaire dashboard',
    detail: 'Occupancy, finance, staff presence, stock alerts, purchasing, and reimbursement operations.',
    icon: BarChart3,
    metrics: [
      { label: 'Billed this month', value: '14M DA', detail: '+8%', tone: 'green' },
      { label: 'Occupancy', value: '77%', detail: '224/300 beds', tone: 'amber' },
      { label: 'Staff present', value: '574/620', detail: '28 on leave', tone: 'blue' },
      { label: 'Stock alerts', value: '3', detail: '2 urgent', tone: 'red' }
    ],
    focus: [
      { label: 'Emergency pressure', detail: '13/16 beds occupied with evening peak approaching.', status: '81%', tone: 'red' },
      { label: 'Insurance recovery', detail: 'Claims are recovering at 71% month to date.', status: 'Synced', tone: 'green' },
      { label: 'Purchasing queue', detail: 'Six Odoo purchase orders are waiting approval.', status: 'Approval', tone: 'amber' }
    ]
  },
  ADMIN: {
    title: 'Admin dashboard',
    detail: 'System health, integrations, audit events, role matrix, facility setup, and security governance.',
    icon: ShieldCheck,
    metrics: [
      { label: 'Active users', value: '412', detail: '620 accounts', tone: 'blue' },
      { label: 'Uptime', value: '99.98%', detail: '30 days', tone: 'green' },
      { label: 'Integrations', value: '4/5', detail: 'One configuring', tone: 'amber' },
      { label: 'Security events', value: '2', detail: '24h', tone: 'red' }
    ],
    focus: [
      { label: 'Odoo, PACS, Lab, MCP', detail: 'Core integrations connected and syncing.', status: 'Connected', tone: 'green' },
      { label: 'Sterilization interface', detail: 'Trace API configured but not released.', status: 'Configuring', tone: 'amber' },
      { label: 'Audit event', detail: 'Three rejected logins and one export event.', status: 'Review', tone: 'red' }
    ]
  },
  SALLE_ATTENTE: {
    title: "Salle d'attente screen",
    detail: 'Public waiting-room queue with called tickets, room assignment, previous calls, and wait time.',
    icon: Monitor,
    metrics: [
      { label: 'Waiting tickets', value: '6', detail: 'Live queue', tone: 'blue' },
      { label: 'Called now', value: 'A-104', detail: 'Room 2', tone: 'green' },
      { label: 'Avg wait', value: '12m', detail: 'Front desk', tone: 'amber' },
      { label: 'Previous calls', value: '4', detail: 'Displayed', tone: 'teal' }
    ],
    focus: [
      { label: 'Public-safe display', detail: 'No clinical details, only ticket and destination.', status: 'Privacy safe', tone: 'green' },
      { label: 'Kiosk feed', detail: 'Reads tickets created from the borne self check-in.', status: 'Synced', tone: 'blue' },
      { label: 'Reception override', detail: 'Staff can call or reset the displayed queue.', status: 'Controlled', tone: 'amber' }
    ]
  },
  BORNE: {
    title: 'Borne patient',
    detail: 'Self check-in flow for card scan, appointment arrival, walk-in reason, and ticket creation.',
    icon: Smartphone,
    metrics: [
      { label: 'Check-ins', value: '18', detail: 'Today', tone: 'green' },
      { label: 'Walk-ins', value: '5', detail: 'Need triage', tone: 'amber' },
      { label: 'ID scans', value: '96%', detail: 'Verified', tone: 'blue' },
      { label: 'Queue tickets', value: '23', detail: 'Created', tone: 'teal' }
    ],
    focus: [
      { label: 'Appointment arrival', detail: 'Patient confirms visit and receives a queue ticket.', status: 'Ready', tone: 'green' },
      { label: 'Walk-in reason', detail: 'Reason is captured before routing to reception or triage.', status: 'Captured', tone: 'blue' },
      { label: 'Waiting-room output', detail: 'Created ticket appears on the public screen queue.', status: 'Linked', tone: 'teal' }
    ]
  }
};

const formatDate = (value?: string | Date | null) => {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : format(date, 'dd/MM/yyyy');
};

export const DashboardPage = () => {
  const t = useI18n();
  const profileQuery = useCurrentProfile();
  const documentsQuery = useDocuments();
  const appointmentsQuery = useAppointments();
  const diagnosesQuery = useProfileDiagnoses();
  const doctorsQuery = useDoctors();
  const currentMemberQuery = useCurrentMember();
  const loggedRole = dashboardRoleFromClinicRole(currentMemberQuery.data?.clinicRole);
  const [activeRole, setActiveRole] = useState<DashboardRole>(loggedRole);
  const [viewMode, setViewMode] = useState<ViewMode>('desktop');
  const [moduleQuery, setModuleQuery] = useState('');

  useEffect(() => {
    setActiveRole(loggedRole);
  }, [loggedRole]);

  if (
    profileQuery.isFetching ||
    documentsQuery.isFetching ||
    appointmentsQuery.isFetching ||
    diagnosesQuery.isFetching ||
    doctorsQuery.isFetching ||
    currentMemberQuery.isFetching
  ) {
    return (
      <div className='flex h-full items-center justify-center'>
        <LoadingSpinner />
      </div>
    );
  }

  if (!profileQuery.data) {
    return null;
  }

  const profile = profileQuery.data;
  const currentMember = currentMemberQuery.data;
  const userName = `${profile.firstName} ${profile.lastName}`.trim() || 'Current patient';
  const documents = documentsQuery.data ?? [];
  const diagnoses = diagnosesQuery.data ?? [];
  const doctors = doctorsQuery.data ?? [];
  const appointments = appointmentsQuery.data ?? [];
  const upcomingAppointments = appointments
    .filter((appointment) => appointment.startDate)
    .sort((a, b) => new Date(a.startDate ?? 0).getTime() - new Date(b.startDate ?? 0).getTime())
    .slice(0, 4);
  const recentDocuments = documents
    .slice()
    .sort((a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime())
    .slice(0, 5);
  const recentDiagnoses = diagnoses
    .slice()
    .sort((a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime())
    .slice(0, 4);
  const activeDiagnoses = diagnoses.filter((diagnosis) => diagnosis.isActive);
  const canUseClinicalInbox =
    currentMember?.documentAccessLevel !== 'NONE' ||
    currentMember?.diagnosisAccessLevel !== 'NONE' ||
    currentMember?.appointmentAccessLevel !== 'NONE' ||
    currentMember?.profileAccessLevel !== 'NONE';
  const canUseSurveillance = Boolean(
    currentMember?.clinicRole &&
      ['ADMIN', 'DOCTOR', 'NURSE', 'FINANCE', 'STOCK_MANAGER', 'TECHNICIAN'].includes(currentMember.clinicRole)
  );
  const canUseOperations = Boolean(
    currentMember?.clinicRole &&
      ['ADMIN', 'DOCTOR', 'NURSE', 'FINANCE', 'STOCK_MANAGER', 'TECHNICIAN', 'RECEPTIONIST'].includes(
        currentMember.clinicRole
      )
  );

  const modules: RouteCard[] = [
        {
          key: 'patient-portal',
          title: 'Patient portal',
          detail: 'Patient-facing record, timeline, AI activity, security, wearables, and sharing controls.',
          href: '/portal',
          icon: HeartPulse,
          badge: 'Patient view',
          roles: allDashboardRoles,
          hidden: currentMember?.profileAccessLevel === 'NONE'
        },
        {
          key: 'documents',
          title: t('dashboard.documents'),
          detail: `${recentDocuments.length} recent, ${documents.length} total. Upload, classify, inspect, and open files.`,
          href: '/documents',
          icon: FileText,
          badge: 'Real document library',
          roles: allDashboardRoles,
          hidden: currentMember?.documentAccessLevel === 'NONE'
        },
        {
          key: 'clinical-inbox',
          title: 'Clinical inbox',
          detail: 'One review queue for imports, unsigned notes, documents, stock issues, and scheduling prep.',
          href: '/clinical-inbox',
          icon: Inbox,
          badge: 'Work queue',
          roles: staffDashboardRoles,
          hidden: !canUseClinicalInbox
        },
        {
          key: 'surveillance',
          title: 'Epidemiology surveillance',
          detail: '41 reported cases, 2 rising pathologies, 1 threshold approaching, and 12 automatic declarations.',
          href: '/surveillance',
          icon: BarChart3,
          badge: 'Public health',
          roles: staffDashboardRoles,
          hidden: !canUseSurveillance
        },
        {
          key: 'analytics-stats',
          title: 'Dashboards and stats',
          detail: 'Consultation trends, occupancy, case mix, finance, and satisfaction graphs.',
          href: '/stats',
          icon: BarChart3,
          badge: 'Analytics',
          roles: dashboardRolesForDemoModule('stats'),
          hidden: !canUseSurveillance
        },
        {
          key: 'operations',
          title: 'Operations command center',
          detail: 'Admissions, beds, emergency triage, OR readiness, discharge tasks, and quality incidents.',
          href: '/operations',
          icon: Activity,
          badge: 'Patient flow',
          roles: staffDashboardRoles,
          hidden: !canUseOperations
        },
        {
          key: 'admissions-adt',
          title: 'Admissions / ADT',
          detail: 'Admission, discharge, transfer events, bed assignment, identity checks, and clinical handoff evidence.',
          href: '/admissions',
          icon: ClipboardList,
          badge: 'Patient flow',
          roles: dashboardRolesForDemoModule('admissions'),
          hidden: !canUseOperations
        },
        {
          key: 'bed-management',
          title: 'Bed management',
          detail: 'Occupancy pressure, reserved beds, isolation holds, transfers, and discharge opportunity signals.',
          href: '/beds',
          icon: Bed,
          badge: 'Capacity',
          roles: dashboardRolesForDemoModule('lits'),
          hidden: !canUseOperations
        },
        {
          key: 'emergency-triage',
          title: 'Emergency / triage',
          detail: 'Acuity queue, critical blockers, emergency diagnostics, and disposition handoff.',
          href: '/emergency-triage',
          icon: HeartPulse,
          badge: 'Acuity board',
          roles: dashboardRolesForDemoModule('urgences'),
          hidden: !canUseOperations
        },
        {
          key: 'or-planning',
          title: 'OR planning',
          detail: 'Operating-room schedule, WHO checklist, anesthesia blockers, sterile sets, and post-op beds.',
          href: '/or-planning',
          icon: Syringe,
          badge: 'Surgery flow',
          roles: dashboardRolesForDemoModule('bloc'),
          hidden: !canUseOperations
        },
        {
          key: 'discharge',
          title: 'Discharge',
          detail: 'Discharge readiness, prescriptions, patient education, billing handoff, and portal publication.',
          href: '/discharge',
          icon: DoorOpen,
          badge: 'Exit readiness',
          roles: dashboardRolesForDemoModule('sortie'),
          hidden: !canUseOperations
        },
        {
          key: 'waiting-room-public',
          title: "Salle d'attente",
          detail: 'Public waiting-room TV queue with called tickets, room assignment, previous calls, and wait time.',
          href: '/waiting-room',
          icon: Monitor,
          badge: 'Public screen',
          roles: waitingRoomDashboardRoles
        },
        {
          key: 'kiosk-public',
          title: 'Borne patient',
          detail: 'Self check-in kiosk for card scan, appointment arrival, walk-in reason, and ticket creation.',
          href: '/kiosk',
          icon: Smartphone,
          badge: 'Self check-in',
          roles: kioskDashboardRoles
        },
        {
          key: 'profiles',
          title: 'Patient profiles',
          detail: 'Select the active patient, edit identity, and continue to the same care context.',
          href: '/profiles',
          icon: Users,
          badge: 'Identity',
          roles: staffDashboardRoles,
          hidden: currentMember?.profileAccessLevel === 'NONE'
        },
        {
          key: 'diagnosis',
          title: t('dashboard.sections.yourDiagnoses'),
          detail: recentDiagnoses[0]?.diagnosis?.name ?? t('dashboard.workspace.noDiagnoses'),
          href: '/medical-data/diagnosis',
          icon: Stethoscope,
          badge: 'Problem list',
          roles: clinicalDashboardRoles,
          hidden: currentMember?.diagnosisAccessLevel === 'NONE'
        },
        {
          key: 'appointments',
          title: t('dashboard.sections.yourAppointments'),
          detail: upcomingAppointments[0]
            ? `${upcomingAppointments[0].title} · ${formatDate(upcomingAppointments[0].startDate ?? upcomingAppointments[0].createdAt)}`
            : t('dashboard.workspace.noUpcomingAppointments'),
          href: activeRole === 'PATIENT' ? '/portal' : '/medical-data/appointments',
          icon: Calendar,
          badge: 'Scheduling',
          roles: dashboardRolesForDemoModule('rdv', true),
          hidden: activeRole !== 'PATIENT' && currentMember?.appointmentAccessLevel === 'NONE'
        },
        {
          key: 'consultations',
          title: 'Consultations',
          detail: 'Clinical notes, unsigned work, visit prep, and patient-ready consultation output.',
          href: '/medical-data/consultations',
          icon: ClipboardList,
          badge: 'Clinical workflow',
          roles: dashboardRolesForDemoModule('consultations'),
          hidden: currentMember?.diagnosisAccessLevel === 'NONE'
        },
        {
          key: 'specialty-forms',
          title: 'Specialty forms',
          detail: 'Guided cardiology, dialysis, ophthalmology, and critical-care session packs with required fields.',
          href: '/medical-data/specialty-forms',
          icon: ClipboardList,
          badge: 'Structured care',
          roles: dashboardRolesForDemoModule('seances'),
          hidden: currentMember?.diagnosisAccessLevel === 'NONE'
        },
        {
          key: 'sessions-treatments',
          title: 'Sessions / treatments',
          detail: 'Full guided treatment sessions with required steps, sign-off, and evidence.',
          href: '/sessions-treatments',
          icon: Stethoscope,
          badge: 'Care pathway',
          roles: dashboardRolesForDemoModule('seances'),
          hidden: currentMember?.diagnosisAccessLevel === 'NONE'
        },
        {
          key: 'laboratory',
          title: 'Laboratory',
          detail: 'Critical values, OCR lab panels, pending validations, and AI-assisted result review.',
          href: '/medical-data/laboratory',
          icon: FlaskConical,
          badge: 'Results',
          roles: dashboardRolesForDemoModule('laboratoire'),
          hidden: currentMember?.documentAccessLevel === 'NONE' && currentMember?.diagnosisAccessLevel === 'NONE'
        },
        {
          key: 'radiology-pacs',
          title: 'Radiology / PACS',
          detail: 'Imaging orders, PACS sync, critical report call-backs, and document handoff.',
          href: '/radiology-pacs',
          icon: Monitor,
          badge: 'Imaging',
          roles: dashboardRolesForDemoModule('radiologie'),
          hidden: currentMember?.documentAccessLevel === 'NONE' && currentMember?.diagnosisAccessLevel === 'NONE'
        },
        {
          key: 'prescriptions',
          title: 'Prescriptions',
          detail: 'Medication safety, active prescriptions, renewals, and pharmacy validation workflow.',
          href: '/medical-data/prescriptions',
          icon: Pill,
          badge: 'Medication',
          roles: dashboardRolesForDemoModule('prescriptions'),
          hidden: currentMember?.diagnosisAccessLevel === 'NONE'
        },
        {
          key: 'care-team',
          title: 'Care team',
          detail: `${doctors.length} clinician${doctors.length === 1 ? '' : 's'} available for profile care coordination.`,
          href: '/medical-data/doctors',
          icon: Users,
          badge: 'Team',
          roles: clinicalDashboardRoles,
          hidden: currentMember?.doctorAccessLevel === 'NONE'
        },
        {
          key: 'device-imports',
          title: 'Device imports',
          detail: 'Review imported ECG/device data before it enters the timeline.',
          href: '/medical-data/device-imports',
          icon: RadioTower,
          badge: 'Parsed data',
          roles: clinicalDashboardRoles,
          hidden: currentMember?.profileAccessLevel === 'NONE'
        },
        {
          key: 'wearables',
          title: 'Wearables',
          detail: 'Connected source review for patient device data and health signals.',
          href: activeRole === 'PATIENT' ? '/portal/wearables' : '/medical-data/wearables',
          icon: Watch,
          badge: 'Device data',
          roles: dashboardRolesForDemoModule('vitals', true),
          hidden: currentMember?.profileAccessLevel === 'NONE'
        },
        {
          key: 'vitals-monitoring',
          title: 'Vitals monitoring',
          detail: 'Staff board for abnormal vitals, nurse rounds, device feeds, and escalation evidence.',
          href: '/vitals-monitoring',
          icon: HeartPulse,
          badge: 'Clinical board',
          roles: dashboardRolesForDemoModule('vitals'),
          hidden: currentMember?.profileAccessLevel === 'NONE'
        },
        {
          key: 'timeline',
          title: 'Timeline',
          detail: 'Open the evidence trail across documents, diagnoses, appointments, and imports.',
          href: '/medical-data/timeline',
          icon: Search,
          badge: 'Evidence trail',
          roles: clinicalDashboardRoles,
          hidden: currentMember?.profileAccessLevel === 'NONE'
        },
        {
          key: 'stock',
          title: 'Stock / pharmacy',
          detail: 'Inventory, pharmacy readiness, reorder signals, and audit-safe stock tasks.',
          href: '/stock-pharmacy',
          icon: PackageSearch,
          badge: 'Operations',
          roles: Array.from(new Set([...dashboardRolesForDemoModule('pharmacie'), ...dashboardRolesForDemoModule('inventaire')])),
          hidden:
            !currentMember?.clinicRole ||
            !['ADMIN', 'DOCTOR', 'NURSE', 'FINANCE', 'STOCK_MANAGER', 'TECHNICIAN'].includes(currentMember.clinicRole)
        },
        {
          key: 'inventory-supply',
          title: 'Inventory / supply',
          detail: 'Thresholds, FEFO expiry, purchase signals, barcode movements, and Odoo supply handoff.',
          href: '/inventory-supply',
          icon: PackageCheck,
          badge: 'Supply readiness',
          roles: dashboardRolesForDemoModule('inventaire')
        },
        {
          key: 'blood-bank',
          title: 'Blood bank',
          detail: 'Blood requests, compatibility checks, FEFO inventory, and transfusion evidence.',
          href: '/blood-bank',
          icon: Droplets,
          badge: 'Blood products',
          roles: dashboardRolesForDemoModule('sang')
        },
        {
          key: 'sterilization',
          title: 'Sterilization',
          detail: 'Autoclave cycles, instrument set traceability, OR readiness, and release checks.',
          href: '/sterilization',
          icon: Recycle,
          badge: 'Traceability',
          roles: dashboardRolesForDemoModule('sterilisation')
        },
        {
          key: 'nutrition',
          title: 'Nutrition / meals',
          detail: 'Diet orders, allergy checks, renal meals, tray delivery, and patient safety flags.',
          href: '/nutrition',
          icon: Salad,
          badge: 'Meals',
          roles: dashboardRolesForDemoModule('nutrition')
        },
        {
          key: 'biomedical',
          title: 'Biomedical equipment',
          detail: 'Device tickets, preventive maintenance, replacement equipment, and uptime evidence.',
          href: '/biomedical',
          icon: Wrench,
          badge: 'Maintenance',
          roles: dashboardRolesForDemoModule('biomedical')
        },
        {
          key: 'implementation-roadmap',
          title: 'Implementation roadmap',
          detail: 'Algeria rollout sequence: ADT, billing, TPA, ERP sync, stock, pharmacy, and purchasing.',
          href: '/implementation-roadmap',
          icon: ClipboardList,
          badge: 'Deployment',
          roles: ['GESTIONNAIRE', 'ADMIN'] as DashboardRole[],
          hidden:
            !currentMember?.clinicRole ||
            !['ADMIN', 'FINANCE', 'STOCK_MANAGER', 'RECEPTIONIST'].includes(currentMember.clinicRole)
        },
        {
          key: 'billing',
          title: 'Billing / Odoo',
          detail: 'Billing workflow, reimbursement planning, and Odoo integration surface.',
          href: '/billing-odoo',
          icon: ReceiptText,
          badge: 'Finance',
          roles: dashboardRolesForDemoModule('facturation'),
          hidden: !currentMember?.clinicRole || !['ADMIN', 'FINANCE', 'STOCK_MANAGER', 'RECEPTIONIST'].includes(currentMember.clinicRole)
        },
        {
          key: 'insurance',
          title: 'Insurance reimbursement',
          detail: 'Eligibility checks, claim packets, payer denials, reimbursement state, and patient balance handoff.',
          href: '/insurance',
          icon: ShieldCheck,
          badge: 'Revenue cycle',
          roles: dashboardRolesForDemoModule('assurance')
        },
        {
          key: 'quality-incidents',
          title: 'Quality / incidents',
          detail: 'Dedicated incident governance, CAPA ownership, review board evidence, and audit readiness.',
          href: '/quality-incidents',
          icon: AlertTriangle,
          badge: 'Governance',
          roles: dashboardRolesForDemoModule('qualite')
        },
        {
          key: 'audit-access-log',
          title: 'Audit / access log',
          detail: 'Patient-visible access events, unusual staff access review, and export audit receipts.',
          href: '/audit-access-log',
          icon: Activity,
          badge: 'Trust evidence',
          roles: dashboardRolesForDemoModule('audit', true)
        },
        {
          key: 'forms-protocols',
          title: 'Forms / protocols',
          detail: 'Configurable protocol builder for forms, required fields, publication, and version control.',
          href: '/forms-protocols',
          icon: FileText,
          badge: 'Protocol builder',
          roles: dashboardRolesForDemoModule('formulaires')
        },
        {
          key: 'hr-payroll',
          title: 'HR / payroll',
          detail: 'Staff coverage, leave, payroll exceptions, credentials, and shift risk.',
          href: '/hr-payroll',
          icon: UserCog,
          badge: 'Administration',
          roles: dashboardRolesForDemoModule('rh')
        },
        {
          key: 'purchasing',
          title: 'Purchasing',
          detail: 'Requisitions, purchase orders, receiving scans, and Odoo approval state.',
          href: '/purchasing',
          icon: ShoppingCart,
          badge: 'Supply chain',
          roles: dashboardRolesForDemoModule('achats')
        },
        {
          key: 'multi-facility',
          title: 'Multi-facility',
          detail: 'Network load, transfers, shared protocols, and cross-site governance.',
          href: '/multi-facility',
          icon: Building2,
          badge: 'Network',
          roles: dashboardRolesForDemoModule('multisite')
        },
        {
          key: 'integrations',
          title: 'Integrations',
          detail: 'Odoo, PACS, lab, device, and sterilization interface status with retry logs.',
          href: '/integrations',
          icon: PlugZap,
          badge: 'Admin',
          roles: dashboardRolesForDemoModule('integrations')
        },
        {
          key: 'facility-setup',
          title: 'Facility setup',
          detail: 'Facility identity, units, beds, services, and policy readiness.',
          href: '/facility-setup',
          icon: Building,
          badge: 'Configuration',
          roles: dashboardRolesForDemoModule('etablissement')
        },
        {
          key: 'roles-permissions',
          title: 'Roles and permissions',
          detail: 'Role access mapped to Medic.pub sidebar, dashboard views, and access evidence.',
          href: '/roles-permissions',
          icon: ShieldCheck,
          badge: 'Role matrix',
          roles: dashboardRolesForDemoModule('roles')
        },
        {
          key: 'members',
          title: 'Members',
          detail: 'Manage care-team members and access boundaries.',
          href: '/members',
          icon: Users,
          badge: 'Access',
          roles: operationsDashboardRoles,
          hidden: currentMember?.memberAccessLevel === 'NONE'
        },
        {
          key: 'history',
          title: 'History',
          detail: 'Review audit history and patient access trail.',
          href: '/history',
          icon: Activity,
          badge: 'Audit',
          roles: patientOperationsDashboardRoles,
          hidden: currentMember?.historyAccessLevel === 'NONE'
        },
        {
          key: 'ai-activity',
          title: 'AI activity',
          detail: 'Patient-visible transparency log for AI suggestions, evidence use, and professional review.',
          href: '/portal/ai-activity',
          icon: Sparkles,
          badge: 'Transparency',
          roles: allDashboardRoles,
          hidden: currentMember?.profileAccessLevel === 'NONE'
        },
        {
          key: 'patient-bills',
          title: 'Patient bills',
          detail: 'Patient invoices, insurance status, receipts, and billing documents.',
          href: '/portal/bills',
          icon: CreditCard,
          badge: 'Portal',
          roles: ['PATIENT', 'GESTIONNAIRE', 'ADMIN'] as DashboardRole[],
          hidden: currentMember?.profileAccessLevel === 'NONE'
        },
        {
          key: 'patient-messages',
          title: 'Patient messages',
          detail: 'Secure care-team messages, attachments, and patient follow-up tasks.',
          href: '/portal/messages',
          icon: MessageCircle,
          badge: 'Portal',
          roles: ['PATIENT', 'MEDECIN', 'INFIRMIER', 'ADMIN'] as DashboardRole[],
          hidden: currentMember?.profileAccessLevel === 'NONE'
        },
        {
          key: 'security-privacy',
          title: 'Security & privacy',
          detail: 'Access controls, audit events, file protections, wearable consent, and production checks.',
          href: '/portal/security',
          icon: ShieldCheck,
          badge: 'Trust center',
          roles: allDashboardRoles,
          hidden: currentMember?.profileAccessLevel === 'NONE'
        },
        {
          key: 'settings',
          title: 'Settings',
          detail: 'Profile settings, account configuration, and security preferences.',
          href: '/settings',
          icon: Settings,
          badge: 'Configuration',
          roles: patientOperationsDashboardRoles,
          hidden: currentMember?.profileAccessLevel === 'NONE'
        },
        {
          key: 'admin-users',
          title: 'Users',
          detail: 'Admin user management and operational permissions.',
          href: '/admin/users',
          icon: ShieldCheck,
          badge: 'Admin',
          roles: adminDashboardRoles,
          hidden: currentMember?.clinicRole !== 'ADMIN'
        },
        {
          key: 'admin-diagnosis',
          title: 'Diagnosis catalog',
          detail: 'Manage diagnosis catalog entries and clinical reference data.',
          href: '/admin/diagnosis',
          icon: Pill,
          badge: 'Catalog',
          roles: adminDashboardRoles,
          hidden: currentMember?.clinicRole !== 'ADMIN'
        }
  ].filter((item) => !item.hidden && item.roles.includes(activeRole));

  const priorityKeys = priorityModuleKeysByRole[activeRole];
  const prioritizedModules = priorityKeys.map((key) => modules.find((item) => item.key === key)).filter((item): item is RouteCard => Boolean(item));
  const workItems = [...prioritizedModules, ...modules.filter((item) => !priorityKeys.includes(item.key))].slice(0, viewMode === 'mobile' ? 6 : 4);
  const normalizedModuleQuery = moduleQuery.trim().toLowerCase();
  const filteredModules = modules.filter((item) => {
    if (!normalizedModuleQuery) return true;

    return [item.title, item.detail, item.badge ?? ''].some((value) => value.toLowerCase().includes(normalizedModuleQuery));
  });
  const groupedModules = moduleGroups
    .map((group) => ({
      ...group,
      items: filteredModules.filter((item) => group.keys.includes(item.key))
    }))
    .filter((group) => group.items.length > 0);
  const isRolePreview = activeRole !== loggedRole;
  const accessRows = [
    { label: 'Documents', value: currentMember?.documentAccessLevel ?? 'NONE' },
    { label: 'Appointments', value: currentMember?.appointmentAccessLevel ?? 'NONE' },
    { label: 'Clinical data', value: currentMember?.diagnosisAccessLevel ?? 'NONE' },
    { label: 'Care team', value: currentMember?.doctorAccessLevel ?? 'NONE' },
    { label: 'Members', value: currentMember?.memberAccessLevel ?? 'NONE' },
    { label: 'History', value: currentMember?.historyAccessLevel ?? 'NONE' }
  ];

  return (
    <main className='medic-dashboard flex w-full flex-col gap-6'>
      <section className='flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between'>
        <div className='min-w-0'>
          <div className='mb-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground'>
            <span>Dashboard</span>
            <span aria-hidden='true'>/</span>
            <span className='font-medium text-foreground'>{userName}</span>
            <span aria-hidden='true'>/</span>
            <span>{loggedRole.toLowerCase()}</span>
          </div>
          <h1 className='text-4xl font-semibold tracking-tight text-balance'>Clinical workspace</h1>
          <p className='mt-2 max-w-2xl text-base text-pretty text-muted-foreground'>
            Open the active patient workspace, handle role-specific work, and move between clinical, operations,
            portal, and admin tools.
          </p>
        </div>
        {currentMember?.documentAccessLevel !== 'NONE' && (
          <Button asChild className='h-11 rounded-lg px-5'>
            <Link href='/documents/create'>
              <FileUpIcon aria-hidden='true' className='size-4' />
              {t('dashboard.workspace.upload')}
            </Link>
          </Button>
        )}
      </section>

      <section className='medic-dashboard-controls' aria-label='Dashboard role and device view'>
        <div>
          <div className='text-xs font-semibold text-muted-foreground'>Role lens</div>
          <div className='mt-2 flex flex-wrap gap-2'>
            {roleOptions.map((roleOption) => (
              <button
                key={roleOption.id}
                type='button'
                aria-pressed={activeRole === roleOption.id}
                className={cn('medic-dashboard-chip', activeRole === roleOption.id && 'is-active')}
                onClick={() => setActiveRole(roleOption.id)}
              >
                <roleOption.icon aria-hidden='true' className='size-4' />
                {roleOption.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className='text-xs font-semibold text-muted-foreground'>Layout</div>
          <div className='mt-2 flex flex-wrap gap-2'>
            <button
              type='button'
              aria-pressed={viewMode === 'desktop'}
              className={cn('medic-dashboard-chip', viewMode === 'desktop' && 'is-active')}
              onClick={() => setViewMode('desktop')}
            >
              <Monitor aria-hidden='true' className='size-4' />
              Desktop
            </button>
            <button
              type='button'
              aria-pressed={viewMode === 'mobile'}
              className={cn('medic-dashboard-chip', viewMode === 'mobile' && 'is-active')}
              onClick={() => setViewMode('mobile')}
            >
              <Smartphone aria-hidden='true' className='size-4' />
              Mobile
            </button>
          </div>
        </div>
        <div className='medic-dashboard-access-note'>
          <ShieldCheck aria-hidden='true' className='size-4' />
          <span>
            {isRolePreview
              ? `${roleOptions.find((item) => item.id === activeRole)?.label} lens active. Signed-in permissions still protect access.`
              : `${modules.length} available modules for this role.`}
          </span>
        </div>
      </section>

      <section className='medic-dashboard-record-grid'>
        <MetricCard icon={FileText} label='Documents' value={documents.length} />
        <MetricCard icon={AlertTriangle} label='Active problems' value={activeDiagnoses.length} tone='amber' />
        <MetricCard icon={Calendar} label='Upcoming visits' value={upcomingAppointments.length} />
        <MetricCard icon={Stethoscope} label='Care team' value={doctors.length} />
      </section>

      <RoleSnapshot activeRole={activeRole} />

      {viewMode === 'mobile' ? (
        <section className='medic-dashboard-mobilehub' aria-label={`${activeRole.toLowerCase()} mobile modules`}>
          <div className='medic-dashboard-mobilehero'>
            <div>
              <div className='text-sm font-medium text-muted-foreground'>Mobile hub</div>
              <h2 className='mt-1 text-2xl font-semibold tracking-tight'>{roleOptions.find((item) => item.id === activeRole)?.label} apps</h2>
            </div>
            <Badge variant='secondary'>
              {filteredModules.length}/{modules.length}
            </Badge>
          </div>
          <div className='flex h-10 items-center gap-2 rounded-lg border border-border bg-background px-3'>
            <Search aria-hidden='true' className='size-4 shrink-0 text-muted-foreground' />
            <input
              className='min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground'
              placeholder='Search modules'
              value={moduleQuery}
              onChange={(event) => setModuleQuery(event.target.value)}
            />
          </div>
          <div className='medic-dashboard-appgrid'>
            {filteredModules.map((item) => (
              <RouteCard key={item.key} item={item} compact />
            ))}
          </div>
          {filteredModules.length === 0 ? <ModuleEmptyState onClear={() => setModuleQuery('')} /> : null}
        </section>
      ) : (
        <>
          <section className='medic-dashboard-lane-layout'>
            <div className='medic-dashboard-worklist'>
              <div className='medic-dashboard-list-head'>
                <div>
                  <div className='font-medium'>{roleOptions.find((item) => item.id === activeRole)?.label} work queue</div>
                  <div className='text-sm text-muted-foreground'>Most likely next places to work for this role.</div>
                </div>
                <Badge variant='secondary' className='tabular-nums'>
                  {workItems.length} next
                </Badge>
              </div>
              <div className='divide-y divide-border'>
                {workItems.map((item) => (
                  <DashboardRow key={item.key} item={item} />
                ))}
              </div>
            </div>

            <div className='medic-dashboard-demo-card rounded-lg border border-border bg-card p-4 shadow-sm'>
              <div className='flex items-center gap-2'>
                <ShieldCheck aria-hidden='true' className='size-5 text-primary' />
                <h2 className='text-lg font-semibold tracking-tight'>Access map</h2>
              </div>
              <p className='mt-1 text-sm text-pretty text-muted-foreground'>Signed-in member access decides which sidebar items and dashboard cards appear.</p>
              <div className='mt-4 grid grid-cols-2 gap-2'>
                {accessRows.map((row) => (
                  <div key={row.label} className='rounded-lg border border-border bg-muted/20 px-3 py-2 text-sm'>
                    <div className='truncate text-xs font-medium text-muted-foreground'>{row.label}</div>
                    <div className='mt-1 font-semibold'>{row.value.replaceAll('_', ' ').toLowerCase()}</div>
                  </div>
                ))}
              </div>
              <div className='mt-5 space-y-3 text-sm'>
                {[
                  modules.find((item) => item.key === 'profiles'),
                  modules.find((item) => item.key === 'documents'),
                  modules.find((item) => item.key === 'clinical-inbox'),
                  modules.find((item) => item.key === 'operations') ??
                    modules.find((item) => item.key === 'timeline') ??
                    modules.find((item) => item.key === 'patient-portal')
                ]
                  .filter((item): item is RouteCard => Boolean(item))
                  .map((item) => (
                    <Link
                      key={item.key}
                      href={item.href}
                      className='group flex items-center gap-3 rounded-lg border border-border bg-muted/25 px-3 py-2 transition-colors hover:bg-muted/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                    >
                      <item.icon aria-hidden='true' className='size-4 text-muted-foreground transition-colors group-hover:text-primary' />
                      <span className='min-w-0 flex-1 truncate'>{item.title}</span>
                      <ArrowRight aria-hidden='true' className='size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5' />
                    </Link>
                  ))}
              </div>
            </div>
          </section>

          <section className='medic-dashboard-lanes space-y-5'>
            <div className='flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between'>
              <div>
                <h2 className='text-2xl font-semibold tracking-tight'>Role modules</h2>
                <p className='mt-1 max-w-2xl text-sm text-muted-foreground'>
                  Grouped entry points for the selected role.
                </p>
              </div>
              <div className='flex flex-col gap-2 sm:flex-row sm:items-center'>
                <div className='flex h-10 items-center gap-2 rounded-lg border border-border bg-background px-3 sm:w-72'>
                  <Search aria-hidden='true' className='size-4 shrink-0 text-muted-foreground' />
                  <input
                    className='min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground'
                    placeholder='Search modules'
                    value={moduleQuery}
                    onChange={(event) => setModuleQuery(event.target.value)}
                  />
                </div>
                <MedicStatusBadge variant='outline'>
                  {filteredModules.length}/{modules.length} visible
                </MedicStatusBadge>
              </div>
            </div>

            {filteredModules.length === 0 ? (
              <ModuleEmptyState onClear={() => setModuleQuery('')} />
            ) : (
              <div className='space-y-5'>
                {groupedModules.map((group) => (
                  <section key={group.id} className='space-y-3'>
                    <div className='flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between'>
                      <div>
                        <h3 className='text-base font-semibold tracking-tight'>{group.title}</h3>
                        <p className='text-sm text-muted-foreground'>{group.detail}</p>
                      </div>
                      <Badge variant='secondary' className='w-fit tabular-nums'>
                        {group.items.length}
                      </Badge>
                    </div>
                    <div className='medic-dashboard-record-grid'>
                      {group.items.map((item) => (
                        <RouteCard key={item.key} item={item} />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
};

const MetricCard = ({
  icon: Icon,
  label,
  value,
  tone = 'default'
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  tone?: 'default' | 'amber';
}) => (
  <div className='medic-dashboard-metric'>
    <div>
      <div className='text-sm font-medium leading-5 text-muted-foreground'>{label}</div>
      <div className='mt-2 text-2xl font-semibold tabular-nums'>{value}</div>
    </div>
    <span className={cn('medic-dashboard-metric-icon', tone === 'amber' && 'is-amber')}>
      <Icon aria-hidden='true' className='size-4' />
    </span>
  </div>
);

const DashboardRow = ({ item }: { item: RouteCard }) => (
  <Link href={item.href} className='medic-dashboard-row group'>
    <div className='min-w-0'>
      <div className='flex min-w-0 items-center gap-2'>
        <item.icon aria-hidden='true' className='size-4 shrink-0 text-primary' />
        <span className='truncate font-medium'>{item.title}</span>
      </div>
      <p className='mt-1 line-clamp-2 text-sm text-muted-foreground'>{item.detail}</p>
      {item.badge ? (
        <div className='mt-3'>
          <Badge variant='outline'>{item.badge}</Badge>
        </div>
      ) : null}
    </div>
    <ArrowRight aria-hidden='true' className='size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5' />
  </Link>
);

const RouteCard = ({ item, compact }: { item: RouteCard; compact?: boolean }) => (
  <Link
    href={item.href}
    className={cn(
      'medic-dashboard-record-card group rounded-lg border border-border bg-card p-4 shadow-sm transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
      compact && 'min-h-36'
    )}
  >
    <div className='flex items-start justify-between gap-3'>
      <span className='flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/40 text-foreground'>
        <item.icon aria-hidden='true' className='size-4' />
      </span>
      <ArrowRight aria-hidden='true' className='size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5' />
    </div>
    <div className='mt-5'>
      <h3 className='line-clamp-1 text-lg font-semibold tracking-tight'>{item.title}</h3>
      <p className='mt-1 line-clamp-2 text-sm text-muted-foreground'>{item.detail}</p>
      {item.badge ? (
        <div className='mt-3'>
          <Badge variant='outline'>{item.badge}</Badge>
        </div>
      ) : null}
    </div>
  </Link>
);

const ModuleEmptyState = ({ onClear }: { onClear: () => void }) => (
  <div className='rounded-lg border border-dashed border-border bg-card p-6 text-center'>
    <Search aria-hidden='true' className='mx-auto size-8 text-muted-foreground' />
    <div className='mt-3 font-medium'>No modules found</div>
    <p className='mt-1 text-sm text-muted-foreground'>Try another module name or clear the search.</p>
    <Button type='button' variant='outline' size='sm' className='mt-4 rounded-lg' onClick={onClear}>
      Clear search
    </Button>
  </div>
);

const snapshotBadgeVariant = (tone?: RoleSnapshotFocus['tone']) =>
  tone === 'red'
    ? 'red'
    : tone === 'amber'
      ? 'yellow'
      : tone === 'green'
        ? 'green'
        : tone === 'blue'
          ? 'blue'
          : 'default';

const RoleSnapshot = ({ activeRole }: { activeRole: DashboardRole }) => {
  const snapshot = roleSnapshots[activeRole];
  const SnapshotIcon = snapshot.icon;

  return (
    <section className='rounded-lg border border-border bg-card p-4 shadow-sm md:p-5' aria-label={`${snapshot.title} snapshot`}>
      <div className='flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between'>
        <div className='min-w-0'>
          <div className='flex flex-wrap items-center gap-2'>
            <span className='inline-flex size-9 items-center justify-center rounded-lg border border-border bg-muted/35 text-primary'>
              <SnapshotIcon aria-hidden='true' className='size-4' />
            </span>
            <div>
              <h2 className='text-xl font-semibold tracking-tight'>{snapshot.title}</h2>
              <p className='mt-1 max-w-3xl text-sm leading-6 text-muted-foreground'>{snapshot.detail}</p>
            </div>
          </div>
        </div>
        <Badge variant='outline'>Role snapshot</Badge>
      </div>

      <div className='mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4'>
        {snapshot.metrics.map((metric) => (
          <div key={metric.label} className='rounded-lg border border-border bg-muted/15 p-3'>
            <div className='text-xs font-medium text-muted-foreground'>{metric.label}</div>
            <div className='mt-2 text-2xl font-semibold tabular-nums'>{metric.value}</div>
            <div
              className={cn(
                'mt-1 text-xs font-semibold',
                metric.tone === 'red'
                  ? 'text-red-600'
                  : metric.tone === 'amber'
                    ? 'text-amber-600'
                    : metric.tone === 'green'
                      ? 'text-green-600'
                      : 'text-muted-foreground'
              )}
            >
              {metric.detail}
            </div>
          </div>
        ))}
      </div>

      <div className='mt-4 grid gap-3 lg:grid-cols-3'>
        {snapshot.focus.map((item) => (
          <div key={item.label} className='rounded-lg border border-border bg-background p-3'>
            <div className='flex items-start justify-between gap-3'>
              <div className='min-w-0'>
                <div className='truncate text-sm font-semibold'>{item.label}</div>
                <p className='mt-1 line-clamp-2 text-sm leading-5 text-muted-foreground'>{item.detail}</p>
              </div>
              <Badge variant={snapshotBadgeVariant(item.tone)} className='shrink-0'>
                {item.status}
              </Badge>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
