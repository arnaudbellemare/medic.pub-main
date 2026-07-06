'use client';

import { demoRoleAccess } from './demo-role-matrix';
import { Badge, type BadgeProps } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { cn } from '@repo/ui/lib/utils';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bed,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  DoorOpen,
  HeartPulse,
  PackageCheck,
  RotateCcw,
  Search,
  ShieldCheck,
  Stethoscope,
  Syringe,
  UsersRound
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

type Tone = 'red' | 'amber' | 'green' | 'blue' | 'teal' | 'gray';
export type DemoCapabilityKey =
  | 'admissions-adt'
  | 'bed-management'
  | 'emergency-triage'
  | 'or-planning'
  | 'discharge'
  | 'analytics-stats'
  | 'inventory-supply'
  | 'roles-permissions';

type CapabilityMetric = {
  label: string;
  value: string;
  detail: string;
  tone?: Tone;
};

type CapabilityLane = {
  id: string;
  label: string;
  icon: LucideIcon;
};

type CapabilityItem = {
  id: string;
  lane: string;
  title: string;
  detail: string;
  owner: string;
  status: string;
  priority: Tone;
  nextAction: string;
  evidence: string;
};

type ProgressSignal = {
  label: string;
  value: number;
  detail: string;
  tone?: Tone;
};

type BarSignal = {
  label: string;
  value: number;
};

type CapabilityConfig = {
  title: string;
  badge: string;
  description: string;
  icon: LucideIcon;
  metrics: CapabilityMetric[];
  lanes: CapabilityLane[];
  items: CapabilityItem[];
  bars?: { title: string; detail: string; values: BarSignal[] };
  progress?: { title: string; detail: string; values: ProgressSignal[] };
  connectedRoutes: Array<{ label: string; href: string }>;
};

const moduleLabels: Record<string, string> = {
  dashboard: 'Dashboard',
  patients: 'Patient records',
  consultations: 'Consultations',
  seances: 'Sessions / treatments',
  prescriptions: 'Prescriptions',
  laboratoire: 'Laboratory',
  radiologie: 'Radiology / PACS',
  vitals: 'Vitals monitoring',
  admissions: 'Admissions / ADT',
  lits: 'Bed management',
  rdv: 'Appointments',
  urgences: 'Emergency / triage',
  bloc: 'OR planning',
  sortie: 'Discharge',
  pharmacie: 'Pharmacy',
  sterilisation: 'Sterilization',
  sang: 'Blood bank',
  nutrition: 'Nutrition / meals',
  biomedical: 'Biomedical equipment',
  facturation: 'Billing',
  assurance: 'Insurance',
  inventaire: 'Inventory / supply',
  rh: 'HR / payroll',
  achats: 'Purchasing',
  stats: 'Dashboards / stats',
  epidemio: 'Epidemiology',
  qualite: 'Quality / incidents',
  audit: 'Audit logs',
  multisite: 'Multi-facility',
  roles: 'Roles / permissions',
  formulaires: 'Forms / protocols',
  integrations: 'Integrations',
  etablissement: 'Facility setup'
};

const toneVariant = (tone: Tone): BadgeProps['variant'] =>
  tone === 'red' ? 'red' : tone === 'amber' ? 'yellow' : tone === 'green' ? 'green' : tone === 'blue' ? 'blue' : 'default';

const toneFill = (tone: Tone = 'teal') =>
  tone === 'red'
    ? 'bg-red-500'
    : tone === 'amber'
      ? 'bg-amber-500'
      : tone === 'green'
        ? 'bg-green-500'
        : tone === 'blue'
          ? 'bg-blue-500'
          : 'bg-primary';

const capabilityConfigs: Record<DemoCapabilityKey, CapabilityConfig> = {
  'admissions-adt': {
    title: 'Admissions / ADT',
    badge: 'Patient flow',
    description: 'Admission, discharge, and transfer events with bed assignment, care-team handoff, and evidence checks.',
    icon: ClipboardList,
    metrics: [
      { label: 'Admissions today', value: '21', detail: '6 transfers', tone: 'blue' },
      { label: 'Waiting bed', value: '4', detail: '2 critical', tone: 'red' },
      { label: 'Identity verified', value: '96%', detail: 'Wristband + profile', tone: 'green' },
      { label: 'ADT exceptions', value: '3', detail: 'Need manager review', tone: 'amber' }
    ],
    lanes: [
      { id: 'intake', label: 'Intake', icon: ClipboardList },
      { id: 'transfer', label: 'Transfers', icon: ArrowRight },
      { id: 'handoff', label: 'Handoffs', icon: ClipboardCheck }
    ],
    items: [
      {
        id: 'adt-icu',
        lane: 'transfer',
        title: 'ED to ICU transfer',
        detail: 'Nadia Kaci has sepsis watch and needs ICU 04 handoff closed.',
        owner: 'Emergency / ICU',
        status: 'Critical',
        priority: 'red',
        nextAction: 'Confirm receiving nurse, monitoring order, and admission timestamp.',
        evidence: 'ADT event, ED note, ICU bed assignment, nurse acknowledgement.'
      },
      {
        id: 'adt-surgery',
        lane: 'intake',
        title: 'Surgery admission delayed',
        detail: 'Reda Amrani admission remains active after INR correction and OR postponement.',
        owner: 'Surgery desk',
        status: 'Postponed',
        priority: 'amber',
        nextAction: 'Keep admission open and sync revised OR plan once INR is safe.',
        evidence: 'Admission form, lab INR, anesthesia note, OR schedule.'
      },
      {
        id: 'adt-cleanup',
        lane: 'handoff',
        title: 'Duplicate contact field',
        detail: 'One admission profile has conflicting phone and emergency-contact data.',
        owner: 'Front desk',
        status: 'Verify',
        priority: 'blue',
        nextAction: 'Confirm identity with patient and update profile contact information.',
        evidence: 'Identity document, consent record, profile change audit.'
      }
    ],
    bars: {
      title: 'Admission source',
      detail: 'Today by entry channel',
      values: [
        { label: 'ED', value: 9 },
        { label: 'Clinic', value: 5 },
        { label: 'Dialysis', value: 3 },
        { label: 'OR', value: 2 },
        { label: 'Portal', value: 2 }
      ]
    },
    progress: {
      title: 'ADT readiness',
      detail: 'Operational checks before handoff',
      values: [
        { label: 'Identity verified', value: 96, detail: 'Wristband scan complete', tone: 'green' },
        { label: 'Bed assigned', value: 81, detail: '17 of 21 assigned', tone: 'amber' },
        { label: 'Clinical handoff', value: 74, detail: 'Awaiting 5 sign-offs', tone: 'blue' },
        { label: 'Billing packet', value: 62, detail: 'Insurance fields missing', tone: 'amber' }
      ]
    },
    connectedRoutes: [
      { label: 'Operations', href: '/operations' },
      { label: 'Profiles', href: '/profiles' }
    ]
  },
  'bed-management': {
    title: 'Bed management',
    badge: 'Capacity',
    description: 'Bed occupancy, reservations, unit pressure, isolation needs, and transfer opportunities.',
    icon: Bed,
    metrics: [
      { label: 'Occupied', value: '224/300', detail: '77% network load', tone: 'amber' },
      { label: 'Critical care', value: '17/20', detail: 'ICU pressure', tone: 'red' },
      { label: 'Reserved', value: '12', detail: 'OR and ED holds', tone: 'blue' },
      { label: 'Ready discharge', value: '9', detail: 'Could free beds', tone: 'green' }
    ],
    lanes: [
      { id: 'pressure', label: 'Pressure', icon: Bed },
      { id: 'reserved', label: 'Reserved', icon: ShieldCheck },
      { id: 'moves', label: 'Moves', icon: ArrowRight }
    ],
    items: [
      {
        id: 'bed-icu',
        lane: 'pressure',
        title: 'ICU bed pressure',
        detail: 'ICU is at 85% with one reserved bed and two expected emergency requests.',
        owner: 'ICU coordinator',
        status: 'High pressure',
        priority: 'red',
        nextAction: 'Review step-down candidates and reserve monitored bed.',
        evidence: 'Bed board, acuity score, transfer candidates, discharge readiness.'
      },
      {
        id: 'bed-ed',
        lane: 'moves',
        title: 'Move stable ED patients',
        detail: 'Three stable emergency patients can move to medicine once rooms are cleaned.',
        owner: 'Patient flow',
        status: 'Move',
        priority: 'amber',
        nextAction: 'Confirm housekeeping status and assign receiving ward.',
        evidence: 'ED queue, cleaning board, physician transfer note.'
      },
      {
        id: 'bed-isolation',
        lane: 'reserved',
        title: 'Isolation room hold',
        detail: 'One isolation room is held for meningitis watch until lab confirmation.',
        owner: 'Infection control',
        status: 'Reserved',
        priority: 'blue',
        nextAction: 'Release or confirm hold when lab result posts.',
        evidence: 'Isolation order, lab status, infection-control note.'
      }
    ],
    progress: {
      title: 'Occupancy by unit',
      detail: 'Unit pressure and reserved beds by service',
      values: [
        { label: 'Emergency', value: 81, detail: '13/16 occupied', tone: 'red' },
        { label: 'ICU', value: 85, detail: '17/20 occupied', tone: 'red' },
        { label: 'Internal medicine', value: 80, detail: '48/60 occupied', tone: 'amber' },
        { label: 'Surgery', value: 73, detail: '41/56 occupied', tone: 'amber' },
        { label: 'Mother-child', value: 69, detail: '33/48 occupied', tone: 'green' },
        { label: 'Oncology', value: 72, detail: '29/40 occupied', tone: 'amber' }
      ]
    },
    connectedRoutes: [
      { label: 'Operations', href: '/operations' },
      { label: 'Multi-facility', href: '/multi-facility' }
    ]
  },
  'emergency-triage': {
    title: 'Emergency / triage',
    badge: 'Acuity board',
    description: 'Emergency triage queue with acuity, critical blockers, bed movement, and clinician acknowledgement.',
    icon: HeartPulse,
    metrics: [
      { label: 'Waiting', value: '13', detail: '3 P1/P2', tone: 'red' },
      { label: 'Avg wait', value: '18m', detail: 'Triage to clinician', tone: 'amber' },
      { label: 'Open beds', value: '3', detail: 'Emergency zone', tone: 'blue' },
      { label: 'Reviewed', value: '86%', detail: 'Within SLA', tone: 'green' }
    ],
    lanes: [
      { id: 'triage', label: 'Triage', icon: HeartPulse },
      { id: 'diagnostics', label: 'Diagnostics', icon: Activity },
      { id: 'disposition', label: 'Disposition', icon: ArrowRight }
    ],
    items: [
      {
        id: 'triage-acs',
        lane: 'triage',
        title: 'P1 chest pain',
        detail: 'Suspected ACS with positive troponin and ECG changes.',
        owner: 'Emergency cardiology',
        status: 'P1',
        priority: 'red',
        nextAction: 'Keep cardiology consult active and track H3 troponin.',
        evidence: 'Triage note, ECG, H0 troponin, cardiology call log.'
      },
      {
        id: 'triage-sepsis',
        lane: 'diagnostics',
        title: 'Sepsis watch labs',
        detail: 'ICU transfer patient has cultures and lactate pending in lab.',
        owner: 'ED / ICU',
        status: 'Watch',
        priority: 'red',
        nextAction: 'Attach lab results to escalation note when posted.',
        evidence: 'Vitals trend, cultures, lactate order, antibiotics timestamp.'
      },
      {
        id: 'triage-stable',
        lane: 'disposition',
        title: 'Three stable patients waiting placement',
        detail: 'Stable ED patients can move after medicine rooms are cleaned.',
        owner: 'Patient flow',
        status: 'Placement',
        priority: 'amber',
        nextAction: 'Assign destination beds and notify receiving nurses.',
        evidence: 'Triage level, physician disposition, bed board.'
      }
    ],
    bars: {
      title: 'Acuity mix',
      detail: 'Current emergency waiting room',
      values: [
        { label: 'P1', value: 2 },
        { label: 'P2', value: 4 },
        { label: 'P3', value: 8 },
        { label: 'P4', value: 5 },
        { label: 'P5', value: 1 }
      ]
    },
    connectedRoutes: [
      { label: 'Clinical inbox', href: '/clinical-inbox' },
      { label: 'Operations', href: '/operations' }
    ]
  },
  'or-planning': {
    title: 'OR planning',
    badge: 'Surgery flow',
    description: 'Operating-room slots, safety checklist readiness, anesthesia blockers, sterile sets, and post-op beds.',
    icon: Syringe,
    metrics: [
      { label: 'Cases today', value: '12', detail: '4 remaining', tone: 'blue' },
      { label: 'Blocked', value: '2', detail: 'INR and sterile set', tone: 'red' },
      { label: 'Checklist ready', value: '84%', detail: 'WHO safety', tone: 'green' },
      { label: 'Turnover avg', value: '22m', detail: 'Room reset', tone: 'amber' }
    ],
    lanes: [
      { id: 'schedule', label: 'Schedule', icon: ClipboardList },
      { id: 'checklist', label: 'Checklist', icon: ClipboardCheck },
      { id: 'resources', label: 'Resources', icon: PackageCheck }
    ],
    items: [
      {
        id: 'or-inr',
        lane: 'schedule',
        title: 'Cholecystectomy postponed',
        detail: 'INR is unsafe for surgery until repeat lab and vitamin K response.',
        owner: 'OR 2 / Anesthesia',
        status: 'Blocked',
        priority: 'red',
        nextAction: 'Hold slot and reschedule after lab confirmation.',
        evidence: 'OR schedule, INR trend, anesthesia note, medication trace.'
      },
      {
        id: 'or-sterile',
        lane: 'resources',
        title: 'Arthroscopy set pending sterilization',
        detail: 'Instrument set is washed but waiting for validated cycle release.',
        owner: 'Sterilization',
        status: 'Waiting',
        priority: 'amber',
        nextAction: 'Prioritize next autoclave cycle and notify OR coordinator.',
        evidence: 'Set barcode, cycle queue, operation time.'
      },
      {
        id: 'or-checklist',
        lane: 'checklist',
        title: 'WHO checklist final sign-off',
        detail: 'Four cases need final safety checklist signature before incision.',
        owner: 'OR charge nurse',
        status: 'Sign-off',
        priority: 'blue',
        nextAction: 'Collect checklist confirmations in the OR board.',
        evidence: 'Checklist, patient identity, procedure consent.'
      }
    ],
    progress: {
      title: 'Room readiness',
      detail: 'Resource signals for today\'s surgical slate',
      values: [
        { label: 'OR 1', value: 100, detail: 'Running', tone: 'green' },
        { label: 'OR 2', value: 62, detail: 'Sterile set pending', tone: 'amber' },
        { label: 'OR 3', value: 84, detail: 'Checklist pending', tone: 'blue' },
        { label: 'Post-op beds', value: 70, detail: '3 beds open', tone: 'amber' }
      ]
    },
    connectedRoutes: [
      { label: 'Sterilization', href: '/sterilization' },
      { label: 'Blood bank', href: '/blood-bank' }
    ]
  },
  discharge: {
    title: 'Discharge',
    badge: 'Exit readiness',
    description: 'Discharge checklist, prescriptions, patient education, billing handoff, and portal publication.',
    icon: DoorOpen,
    metrics: [
      { label: 'Planned today', value: '18', detail: '9 ready', tone: 'green' },
      { label: 'Blocked', value: '5', detail: 'Pharmacy and billing', tone: 'amber' },
      { label: 'Portal packets', value: '12', detail: 'Published', tone: 'blue' },
      { label: 'Readmissions risk', value: '3', detail: 'Needs follow-up', tone: 'red' }
    ],
    lanes: [
      { id: 'clinical', label: 'Clinical ready', icon: Stethoscope },
      { id: 'patient', label: 'Patient education', icon: UsersRound },
      { id: 'billing', label: 'Billing handoff', icon: CreditCard }
    ],
    items: [
      {
        id: 'dc-fatima',
        lane: 'clinical',
        title: 'Cardiology discharge packet',
        detail: 'Fatima Hadj needs final prescription reconciliation and education note.',
        owner: 'Cardiology',
        status: '80% ready',
        priority: 'amber',
        nextAction: 'Complete education note and publish discharge summary to portal.',
        evidence: 'Discharge checklist, prescriptions, education status.'
      },
      {
        id: 'dc-highrisk',
        lane: 'patient',
        title: 'High readmission risk follow-up',
        detail: 'Three discharges need 48-hour message and appointment follow-up.',
        owner: 'Care coordination',
        status: 'Follow-up',
        priority: 'red',
        nextAction: 'Schedule calls, portal messages, and next appointments.',
        evidence: 'Risk score, discharge diagnosis, care-plan instructions.'
      },
      {
        id: 'dc-billing',
        lane: 'billing',
        title: 'Insurance packet before exit',
        detail: 'Surgery discharge cannot close until insurance packet is attached.',
        owner: 'Billing office',
        status: 'Missing docs',
        priority: 'amber',
        nextAction: 'Attach procedure note and claim checklist.',
        evidence: 'Bill, claim requirements, procedure note, insurer fields.'
      }
    ],
    progress: {
      title: 'Readiness by workstream',
      detail: 'Checklist state before patient leaves',
      values: [
        { label: 'Clinical summary', value: 88, detail: '12 published', tone: 'green' },
        { label: 'Pharmacy reconciliation', value: 72, detail: '5 waiting pharmacy', tone: 'amber' },
        { label: 'Patient education', value: 80, detail: 'Needs signatures', tone: 'blue' },
        { label: 'Billing handoff', value: 63, detail: 'Insurance docs missing', tone: 'amber' }
      ]
    },
    connectedRoutes: [
      { label: 'Patient messages', href: '/portal/messages' },
      { label: 'Patient bills', href: '/portal/bills' }
    ]
  },
  'analytics-stats': {
    title: 'Dashboards and stats',
    badge: 'Analytics',
    description: 'Clinical activity, occupancy, case mix, finance, and satisfaction signals for managers and admins.',
    icon: BarChart3,
    metrics: [
      { label: 'Consultations', value: '6,400', detail: '+6% month', tone: 'green' },
      { label: 'Occupancy', value: '77%', detail: '224/300 beds', tone: 'amber' },
      { label: 'Avg stay', value: '4.6d', detail: '-0.4d', tone: 'blue' },
      { label: 'Satisfaction', value: '91%', detail: '+3 pts', tone: 'green' }
    ],
    lanes: [
      { id: 'activity', label: 'Activity', icon: BarChart3 },
      { id: 'finance', label: 'Finance', icon: CreditCard },
      { id: 'quality', label: 'Quality', icon: ShieldCheck }
    ],
    items: [
      {
        id: 'stat-month',
        lane: 'activity',
        title: 'Monthly consultation trend',
        detail: 'Consultations rose from 5.4k to 6.4k across six months.',
        owner: 'Clinical operations',
        status: 'Trending up',
        priority: 'green',
        nextAction: 'Compare demand with staffing and appointment availability.',
        evidence: 'Consultation count, appointment utilization, clinician roster.'
      },
      {
        id: 'stat-finance',
        lane: 'finance',
        title: 'Insurance recovery at 71%',
        detail: 'Finance summary is synced with billing/Odoo recovery state.',
        owner: 'Gestionnaire',
        status: 'Synced',
        priority: 'blue',
        nextAction: 'Review unpaid invoices and payer backlog.',
        evidence: 'Odoo export, insurance claims, patient bill ledger.'
      },
      {
        id: 'stat-quality',
        lane: 'quality',
        title: 'Quality review trend',
        detail: 'Incident closure is improving but CAPA due dates need governance review.',
        owner: 'Quality board',
        status: 'Review',
        priority: 'amber',
        nextAction: 'Open governance module and close due corrective actions.',
        evidence: 'Incident register, CAPA dates, review board minutes.'
      }
    ],
    bars: {
      title: 'Consultations - six months',
      detail: 'Monthly activity trend',
      values: [
        { label: 'Jan', value: 5400 },
        { label: 'Feb', value: 5100 },
        { label: 'Mar', value: 5900 },
        { label: 'Apr', value: 5700 },
        { label: 'May', value: 6200 },
        { label: 'Jun', value: 6400 }
      ]
    },
    progress: {
      title: 'Top case mix',
      detail: 'Clinical distribution across tracked problems',
      values: [
        { label: 'Hypertension', value: 81, detail: '18% of tracked problems', tone: 'blue' },
        { label: 'Type 2 diabetes', value: 63, detail: '14% of tracked problems', tone: 'amber' },
        { label: 'CKD dialysis', value: 41, detail: '9% of tracked problems', tone: 'teal' },
        { label: 'Trauma', value: 36, detail: '8% of tracked problems', tone: 'red' },
        { label: 'Heart disease', value: 32, detail: '7% of tracked problems', tone: 'green' }
      ]
    },
    connectedRoutes: [
      { label: 'Surveillance', href: '/surveillance' },
      { label: 'Billing / Odoo', href: '/billing-odoo' }
    ]
  },
  'inventory-supply': {
    title: 'Inventory / supply',
    badge: 'Supply readiness',
    description: 'Inventory thresholds, FEFO expiry, purchase signals, barcode movements, and Odoo supply handoff.',
    icon: PackageCheck,
    metrics: [
      { label: 'Low stock', value: '3', detail: '2 urgent', tone: 'red' },
      { label: 'Expiring soon', value: '12', detail: '7 days', tone: 'amber' },
      { label: 'Orders open', value: '18', detail: '6 approval', tone: 'blue' },
      { label: 'Scanned today', value: '241', detail: 'Movements', tone: 'green' }
    ],
    lanes: [
      { id: 'thresholds', label: 'Thresholds', icon: AlertTriangle },
      { id: 'expiry', label: 'Expiry', icon: PackageCheck },
      { id: 'orders', label: 'Orders', icon: ClipboardList }
    ],
    items: [
      {
        id: 'inv-heparin',
        lane: 'thresholds',
        title: 'Heparin under ward threshold',
        detail: 'Ward stock is below threshold and pharmacy forecast predicts 36h stock-out.',
        owner: 'Stock / Pharmacy',
        status: 'Urgent',
        priority: 'red',
        nextAction: 'Create urgent reorder and notify purchasing.',
        evidence: 'Stock count, consumption forecast, threshold policy.'
      },
      {
        id: 'inv-expiry',
        lane: 'expiry',
        title: 'Cefazolin expires within 7 days',
        detail: 'Batch #B1102 should be prioritized using FEFO movement.',
        owner: 'Pharmacy',
        status: 'FEFO',
        priority: 'amber',
        nextAction: 'Move batch to priority shelf and alert prescribing teams.',
        evidence: 'Lot number, expiry date, movement audit.'
      },
      {
        id: 'inv-po',
        lane: 'orders',
        title: 'Six purchase orders need approval',
        detail: 'Odoo approval queue is waiting on missing cost center.',
        owner: 'Purchasing',
        status: 'Approval',
        priority: 'blue',
        nextAction: 'Resolve cost center and push Odoo approval.',
        evidence: 'PO batch, supplier, approval state.'
      }
    ],
    progress: {
      title: 'Supply risk',
      detail: 'Inventory state from stock, pharmacy, and purchasing',
      values: [
        { label: 'Antibiotics', value: 28, detail: 'Cefazolin below target', tone: 'red' },
        { label: 'Anticoagulants', value: 42, detail: 'Heparin urgent reorder', tone: 'red' },
        { label: 'IV fluids', value: 76, detail: 'Stable', tone: 'green' },
        { label: 'Cold chain', value: 58, detail: 'Insulin near threshold', tone: 'amber' }
      ]
    },
    connectedRoutes: [
      { label: 'Stock / pharmacy', href: '/stock-pharmacy' },
      { label: 'Purchasing', href: '/purchasing' }
    ]
  },
  'roles-permissions': {
    title: 'Roles and permissions',
    badge: 'Role matrix',
    description: 'Role access mapped to Medic.pub sidebar visibility, dashboard views, and audit evidence.',
    icon: ShieldCheck,
    metrics: [
      { label: 'Staff roles', value: '4', detail: 'Medecin to admin', tone: 'blue' },
      { label: 'Public roles', value: '2', detail: 'Waiting room + kiosk', tone: 'teal' },
      { label: 'Patient modules', value: '12', detail: 'Portal scope', tone: 'green' },
      { label: 'Admin modules', value: '32', detail: 'Full matrix', tone: 'amber' }
    ],
    lanes: [
      { id: 'staff', label: 'Staff matrix', icon: UsersRound },
      { id: 'public', label: 'Public access', icon: Activity },
      { id: 'audit', label: 'Audit', icon: ShieldCheck }
    ],
    items: [
      {
        id: 'role-staff',
        lane: 'staff',
        title: 'Demo staff roles mapped',
        detail: 'Medecin, infirmier, gestionnaire, and admin map to actual dashboard and sidebar access.',
        owner: 'Access control',
        status: 'Mapped',
        priority: 'green',
        nextAction: 'Use the dashboard role lens to inspect each role surface.',
        evidence: 'demoRoleAccess, sidebar visibility, dashboard route cards.'
      },
      {
        id: 'role-public',
        lane: 'public',
        title: 'Salle attente and borne roles',
        detail: 'Public waiting room and kiosk are available as separate role previews and routes.',
        owner: 'Reception',
        status: 'Live',
        priority: 'blue',
        nextAction: 'Open kiosk and waiting-room routes during reception testing.',
        evidence: 'Ticket queue, called ticket, local queue event.'
      },
      {
        id: 'role-audit',
        lane: 'audit',
        title: 'Permission audit evidence',
        detail: 'Access changes should stay visible through history, audit log, and patient-visible access events.',
        owner: 'Privacy officer',
        status: 'Audited',
        priority: 'amber',
        nextAction: 'Review access events when changing member permissions.',
        evidence: 'Member role, access levels, history and audit pages.'
      }
    ],
    progress: {
      title: 'Role coverage',
      detail: 'Module visibility by staff role',
      values: [
        { label: 'Medecin', value: 63, detail: `${demoRoleAccess.medecin.length} modules`, tone: 'blue' },
        { label: 'Infirmier', value: 53, detail: `${demoRoleAccess.infirmier.length} modules`, tone: 'green' },
        { label: 'Gestionnaire', value: 59, detail: `${demoRoleAccess.gestionnaire.length} modules`, tone: 'amber' },
        { label: 'Admin', value: 100, detail: `${demoRoleAccess.admin.length} modules`, tone: 'teal' }
      ]
    },
    connectedRoutes: [
      { label: 'Members', href: '/members' },
      { label: 'Admin users', href: '/admin/users' }
    ]
  }
};

export const DemoCapabilityPage = ({ moduleKey }: { moduleKey: DemoCapabilityKey }) => {
  const config = capabilityConfigs[moduleKey];
  const ModuleIcon = config.icon;
  const [selectedLane, setSelectedLane] = useState('all');
  const [query, setQuery] = useState('');
  const [selectedItemId, setSelectedItemId] = useState(config.items[0]?.id ?? '');
  const [closedIds, setClosedIds] = useState<string[]>([]);

  const lanes = [{ id: 'all', label: 'All work', icon: config.icon }, ...config.lanes];
  const filteredItems = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return config.items.filter((item) => {
      const matchesLane = selectedLane === 'all' || item.lane === selectedLane;
      const matchesQuery =
        normalizedQuery.length === 0 ||
        [item.title, item.detail, item.owner, item.status, item.nextAction, item.evidence].some((value) =>
          value.toLowerCase().includes(normalizedQuery)
        );

      return matchesLane && matchesQuery;
    });
  }, [config.items, query, selectedLane]);

  const selectedItem = filteredItems.find((item) => item.id === selectedItemId) ?? filteredItems[0] ?? config.items[0];
  const hasActiveFilters = selectedLane !== 'all' || query.trim().length > 0;
  const resetWorkFilters = () => {
    setSelectedLane('all');
    setQuery('');
    setSelectedItemId(config.items[0]?.id ?? '');
  };

  const toggleClosed = () => {
    if (!selectedItem) return;

    setClosedIds((current) =>
      current.includes(selectedItem.id)
        ? current.filter((id) => id !== selectedItem.id)
        : [...current, selectedItem.id]
    );
  };

  return (
    <main className='mx-auto flex w-full max-w-[1180px] flex-col gap-5 px-3 pb-10 md:px-6'>
      <section className='rounded-lg border border-border bg-card p-4 shadow-sm md:p-5'>
        <div className='flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between'>
          <div className='min-w-0'>
            <div className='flex flex-wrap items-center gap-2'>
              <h1 className='text-3xl font-semibold tracking-tight text-balance'>{config.title}</h1>
              <Badge variant='outline'>{config.badge}</Badge>
            </div>
            <p className='mt-2 max-w-3xl text-sm leading-6 text-muted-foreground'>{config.description}</p>
          </div>
          <div className='flex flex-wrap gap-2'>
            {config.connectedRoutes.map((route, index) => (
              <Button key={route.href} asChild variant={index === 0 ? 'default' : 'outline'} className='rounded-lg'>
                <Link href={route.href}>
                  {index === 0 ? <ArrowRight aria-hidden='true' className='size-4' /> : null}
                  {route.label}
                </Link>
              </Button>
            ))}
          </div>
        </div>
      </section>

      <section className='grid gap-3 sm:grid-cols-2 xl:grid-cols-4' aria-label={`${config.title} summary`}>
        {config.metrics.map((metric) => (
          <MetricCard key={metric.label} metric={metric} icon={config.icon} />
        ))}
      </section>

      {(config.bars || config.progress || moduleKey === 'roles-permissions') && (
        <section className='grid gap-5 lg:grid-cols-2'>
          {config.bars ? <BarPanel title={config.bars.title} detail={config.bars.detail} values={config.bars.values} /> : null}
          {config.progress ? (
            <ProgressPanel title={config.progress.title} detail={config.progress.detail} values={config.progress.values} />
          ) : null}
          {moduleKey === 'roles-permissions' ? <RoleMatrixPanel /> : null}
        </section>
      )}

      <section className='grid gap-5 xl:grid-cols-[230px_minmax(0,1fr)_340px]'>
        <aside className='rounded-lg border border-border bg-card p-3 shadow-sm'>
          <div className='text-xs font-semibold text-muted-foreground'>Workflow lanes</div>
          <div className='mt-3 grid gap-1'>
            {lanes.map((lane) => {
              const Icon = lane.icon;
              const active = selectedLane === lane.id;
              const count = lane.id === 'all' ? config.items.length : config.items.filter((item) => item.lane === lane.id).length;

              return (
                <button
                  key={lane.id}
                  type='button'
                  aria-pressed={active}
                  className={cn(
                    'flex min-h-10 w-full items-center justify-between gap-3 rounded-lg px-3 text-left text-sm font-medium transition-colors hover:bg-muted/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    active ? 'bg-muted/60 text-foreground' : 'text-muted-foreground'
                  )}
                  onClick={() => {
                    setSelectedLane(lane.id);
                    setSelectedItemId('');
                  }}
                >
                  <span className='inline-flex min-w-0 items-center gap-2'>
                    <Icon aria-hidden='true' className='size-4 shrink-0 text-primary' />
                    <span className='truncate'>{lane.label}</span>
                  </span>
                  <span className='tabular-nums'>{count}</span>
                </button>
              );
            })}
          </div>
        </aside>

        <section className='overflow-hidden rounded-lg border border-border bg-card shadow-sm'>
          <div className='flex flex-col gap-4 border-b border-border p-4 lg:flex-row lg:items-end lg:justify-between'>
            <div>
              <h2 className='text-lg font-semibold tracking-tight'>Open work</h2>
              <p className='mt-1 text-sm text-muted-foreground'>Select a case to review the next action and evidence.</p>
            </div>
            <div className='flex h-10 min-w-0 items-center gap-2 rounded-lg border border-border bg-background px-3 lg:w-72'>
              <Search aria-hidden='true' className='size-4 shrink-0 text-muted-foreground' />
              <input
                className='min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground'
                placeholder={`Search ${config.title.toLowerCase()}`}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setSelectedItemId('');
                }}
              />
            </div>
          </div>

          <div className='divide-y divide-border'>
            {filteredItems.length === 0 ? (
              <div className='grid min-h-56 place-items-center p-6 text-center'>
                <div>
                  <ClipboardCheck aria-hidden='true' className='mx-auto size-8 text-muted-foreground' />
                  <div className='mt-3 font-medium'>No matching work items.</div>
                  <p className='mt-1 text-sm text-muted-foreground'>Clear the search or switch lanes.</p>
                  {hasActiveFilters ? (
                    <Button type='button' variant='outline' size='sm' className='mt-4' onClick={resetWorkFilters}>
                      <RotateCcw aria-hidden='true' className='size-4' />
                      Reset worklist
                    </Button>
                  ) : null}
                </div>
              </div>
            ) : (
              filteredItems.map((item) => (
                <button
                  key={item.id}
                  type='button'
                  aria-pressed={selectedItem?.id === item.id}
                  className={cn(
                    'grid w-full gap-3 p-4 text-left transition-colors hover:bg-muted/35 md:grid-cols-[minmax(0,1fr)_120px]',
                    selectedItem?.id === item.id && 'bg-muted/45'
                  )}
                  onClick={() => setSelectedItemId(item.id)}
                >
                  <div className='min-w-0'>
                    <div className='flex min-w-0 items-center gap-2'>
                      <ModuleIcon aria-hidden='true' className='size-4 shrink-0 text-primary' />
                      <span className='truncate font-medium'>{item.title}</span>
                    </div>
                    <p className='mt-1 line-clamp-2 text-sm text-muted-foreground'>{item.detail}</p>
                    <div className='mt-2 flex flex-wrap gap-2'>
                      <Badge variant='outline'>{item.owner}</Badge>
                      {closedIds.includes(item.id) ? <Badge variant='green'>Closed</Badge> : null}
                    </div>
                  </div>
                  <Badge variant={toneVariant(item.priority)} className='h-fit justify-self-start md:justify-self-end'>
                    {item.status}
                  </Badge>
                </button>
              ))
            )}
          </div>
        </section>

        <aside className='rounded-lg border border-border bg-card p-4 shadow-sm'>
          {selectedItem ? (
            <>
              <div className='flex items-start justify-between gap-3'>
                <div>
                  <div className='text-sm text-muted-foreground'>Selected item</div>
                  <h2 className='mt-1 text-xl font-semibold text-balance'>{selectedItem.title}</h2>
                </div>
                <Badge variant={toneVariant(selectedItem.priority)}>{selectedItem.status}</Badge>
              </div>
              <div className='mt-4 flex flex-wrap gap-2'>
                <Badge variant='outline'>{selectedItem.owner}</Badge>
                <Badge variant={closedIds.includes(selectedItem.id) ? 'green' : 'secondary'}>
                  {closedIds.includes(selectedItem.id) ? 'Closed' : 'Open'}
                </Badge>
              </div>
              <div className='mt-5 space-y-3'>
                <DetailBlock label='Detail' value={selectedItem.detail} />
                <DetailBlock label='Next action' value={selectedItem.nextAction} />
                <DetailBlock label='Evidence' value={selectedItem.evidence} />
              </div>
              <Button className='mt-5 w-full rounded-lg' onClick={toggleClosed}>
                <CheckCircle2 aria-hidden='true' className='size-4' />
                {closedIds.includes(selectedItem.id) ? 'Reopen item' : 'Mark closed'}
              </Button>
            </>
          ) : (
            <div className='rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground'>
              Select a work item to inspect its evidence.
            </div>
          )}
        </aside>
      </section>
    </main>
  );
};

const MetricCard = ({ metric, icon: Icon }: { metric: CapabilityMetric; icon: LucideIcon }) => (
  <div className='min-h-32 rounded-lg border border-border bg-card p-4 shadow-sm'>
    <div className='flex items-start justify-between gap-3'>
      <div className='min-w-0'>
        <div className='line-clamp-2 text-sm font-medium leading-5 text-muted-foreground'>{metric.label}</div>
        <div className='mt-3 text-2xl font-semibold tracking-tight tabular-nums'>{metric.value}</div>
        <div className={cn('mt-1 text-sm font-semibold', metric.tone === 'red' ? 'text-red-600' : metric.tone === 'amber' ? 'text-amber-600' : metric.tone === 'green' ? 'text-green-600' : 'text-muted-foreground')}>
          {metric.detail}
        </div>
      </div>
      <span className='inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/35 text-primary'>
        <Icon aria-hidden='true' className='size-4' />
      </span>
    </div>
  </div>
);

const BarPanel = ({ title, detail, values }: { title: string; detail: string; values: BarSignal[] }) => {
  const maxValue = Math.max(...values.map((value) => value.value), 1);

  return (
    <section className='rounded-lg border border-border bg-card p-4 shadow-sm'>
      <div className='flex items-center justify-between gap-3'>
        <div>
          <h2 className='text-lg font-semibold tracking-tight'>{title}</h2>
          <p className='mt-1 text-sm text-muted-foreground'>{detail}</p>
        </div>
        <BarChart3 aria-hidden='true' className='size-5 text-primary' />
      </div>
      <div className='mt-6 grid min-h-56 grid-cols-5 items-end gap-3 sm:grid-cols-6' role='list'>
        {values.map((bar) => {
          const height = Math.max(42, Math.round((bar.value / maxValue) * 172));
          const isPeak = bar.value === maxValue;

          return (
            <div key={bar.label} className='flex min-w-0 flex-col items-center gap-2' role='listitem'>
              <div className='text-xs font-semibold tabular-nums text-muted-foreground'>{bar.value >= 1000 ? `${(bar.value / 1000).toFixed(1)}k` : bar.value}</div>
              <div
                className={cn(
                  'w-full max-w-16 rounded-t-lg border border-primary/15 transition-colors',
                  isPeak ? 'bg-primary' : 'bg-primary/20'
                )}
                style={{ height }}
              />
              <div className='max-w-full truncate text-xs font-medium text-muted-foreground'>{bar.label}</div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

const ProgressPanel = ({ title, detail, values }: { title: string; detail: string; values: ProgressSignal[] }) => (
  <section className='rounded-lg border border-border bg-card p-4 shadow-sm'>
    <div className='flex items-center justify-between gap-3'>
      <div>
        <h2 className='text-lg font-semibold tracking-tight'>{title}</h2>
        <p className='mt-1 text-sm text-muted-foreground'>{detail}</p>
      </div>
      <Activity aria-hidden='true' className='size-5 text-primary' />
    </div>
    <div className='mt-5 space-y-4'>
      {values.map((item) => (
        <div key={item.label}>
          <div className='flex items-center justify-between gap-3 text-sm'>
            <div className='min-w-0'>
              <div className='truncate font-medium'>{item.label}</div>
              <div className='mt-0.5 truncate text-xs text-muted-foreground'>{item.detail}</div>
            </div>
            <div className='font-semibold tabular-nums'>{item.value}%</div>
          </div>
          <div className='mt-2 h-2 rounded-full bg-muted'>
            <div className={cn('h-2 rounded-full', toneFill(item.tone))} style={{ width: `${item.value}%` }} />
          </div>
        </div>
      ))}
    </div>
  </section>
);

const RoleMatrixPanel = () => {
  const rows = [
    { role: 'Medecin', access: demoRoleAccess.medecin },
    { role: 'Infirmier', access: demoRoleAccess.infirmier },
    { role: 'Gestionnaire', access: demoRoleAccess.gestionnaire },
    { role: 'Admin', access: demoRoleAccess.admin }
  ];

  return (
    <section className='rounded-lg border border-border bg-card p-4 shadow-sm lg:col-span-2'>
      <div className='flex items-center justify-between gap-3'>
        <div>
          <h2 className='text-lg font-semibold tracking-tight'>Role access matrix</h2>
          <p className='mt-1 text-sm text-muted-foreground'>Used by dashboard preview, sidebar visibility, and module entry points.</p>
        </div>
        <ShieldCheck aria-hidden='true' className='size-5 text-primary' />
      </div>
      <div className='mt-4 grid gap-3 md:grid-cols-2'>
        {rows.map((row) => (
          <div key={row.role} className='rounded-lg border border-border bg-muted/15 p-3'>
            <div className='flex items-center justify-between gap-3'>
              <div className='font-semibold'>{row.role}</div>
              <Badge variant='secondary'>{row.access.length} modules</Badge>
            </div>
            <div className='mt-3 flex flex-wrap gap-1.5'>
              {row.access.map((moduleId) => (
                <Badge key={`${row.role}-${moduleId}`} variant='outline' className='max-w-full'>
                  {moduleLabels[moduleId] ?? moduleId}
                </Badge>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

const DetailBlock = ({ label, value }: { label: string; value: string }) => (
  <div className='rounded-lg border border-border bg-muted/15 p-3 text-sm'>
    <div className='text-xs font-semibold text-muted-foreground'>{label}</div>
    <div className='mt-1 leading-6'>{value}</div>
  </div>
);
