'use client';

import { isDemoSessionActive } from '@/lib/demo-auth';
import { orpc, queryClient } from '@/lib/orpc';
import { Badge, BadgeProps } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { cn } from '@repo/ui/lib/utils';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bed,
  Building,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  Droplets,
  FileClock,
  FileText,
  HeartPulse,
  MessageCircle,
  Monitor,
  PackageCheck,
  PlugZap,
  RadioTower,
  Recycle,
  RotateCcw,
  Salad,
  Search,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Stethoscope,
  Syringe,
  UserCog,
  Wrench
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

type Tone = 'red' | 'amber' | 'green' | 'blue' | 'teal' | 'gray';
type DepartmentModuleKey =
  | 'blood-bank'
  | 'sterilization'
  | 'nutrition'
  | 'biomedical'
  | 'sessions-treatments'
  | 'radiology-pacs'
  | 'vitals-monitoring'
  | 'insurance'
  | 'quality-incidents'
  | 'audit-access-log'
  | 'forms-protocols'
  | 'hr-payroll'
  | 'purchasing'
  | 'multi-facility'
  | 'integrations'
  | 'facility-setup'
  | 'patient-bills'
  | 'patient-messages';

type ModuleMetric = {
  label: string;
  value: string;
  detail: string;
  tone?: Tone;
};

type ModuleLane = {
  id: string;
  label: string;
  icon: LucideIcon;
};

type ModuleItem = {
  id: string;
  lane: string;
  title: string;
  detail: string;
  owner: string;
  status: string;
  priority: Tone;
  nextAction: string;
  evidence: string;
  completed?: boolean;
  lockVersion?: number;
};

type ModuleConfig = {
  title: string;
  badge: string;
  description: string;
  icon: LucideIcon;
  metrics: ModuleMetric[];
  lanes: ModuleLane[];
  items: ModuleItem[];
  connectedRoutes: Array<{ label: string; href: string }>;
};

const toneVariant = (tone: Tone): BadgeProps['variant'] =>
  tone === 'red' ? 'red' : tone === 'amber' ? 'yellow' : tone === 'green' ? 'green' : tone === 'blue' ? 'blue' : 'outline';

const toneText = (tone: Tone) =>
  tone === 'red'
    ? 'text-red-700'
    : tone === 'amber'
      ? 'text-amber-700'
      : tone === 'green'
        ? 'text-green-700'
        : tone === 'teal'
          ? 'text-primary'
          : 'text-muted-foreground';

const progressFill = (tone: Tone) =>
  tone === 'red'
    ? 'bg-red-500'
    : tone === 'amber'
      ? 'bg-amber-500'
      : tone === 'green'
        ? 'bg-green-500'
        : tone === 'blue'
          ? 'bg-blue-500'
          : 'bg-primary';

const moduleConfigs: Record<DepartmentModuleKey, ModuleConfig> = {
  'blood-bank': {
    title: 'Blood bank',
    badge: 'Ancillary service',
    description: 'Track blood product availability, compatibility checks, urgent requests, and transfusion evidence.',
    icon: Droplets,
    metrics: [
      { label: 'Available units', value: '128', detail: '42 O+ · 18 O-', tone: 'green' },
      { label: 'Urgent requests', value: '3', detail: 'OR and ICU', tone: 'red' },
      { label: 'Expiring soon', value: '7', detail: 'Use within 72h', tone: 'amber' },
      { label: 'Crossmatches', value: '16', detail: '12 ready', tone: 'blue' }
    ],
    lanes: [
      { id: 'requests', label: 'Requests', icon: ClipboardList },
      { id: 'compatibility', label: 'Compatibility', icon: ShieldCheck },
      { id: 'inventory', label: 'Inventory', icon: PackageCheck }
    ],
    items: [
      {
        id: 'bb-or',
        lane: 'requests',
        title: 'OR 2 urgent RBC request',
        detail: 'Reda Amrani needs two packed RBC units reserved before revised surgery slot.',
        owner: 'Blood bank / OR',
        status: 'Urgent',
        priority: 'red',
        nextAction: 'Confirm crossmatch and reserve two O+ units for OR 2.',
        evidence: 'Order, blood type, crossmatch result, OR schedule.'
      },
      {
        id: 'bb-icu',
        lane: 'compatibility',
        title: 'ICU plasma compatibility',
        detail: 'Nadia Kaci has plasma request pending second identity check.',
        owner: 'ICU',
        status: 'Second check',
        priority: 'amber',
        nextAction: 'Complete bedside identity verification before release.',
        evidence: 'Patient wristband scan, unit barcode, nurse confirmation.'
      },
      {
        id: 'bb-expiry',
        lane: 'inventory',
        title: 'Platelets expire tonight',
        detail: 'Seven platelet units should be prioritized using FEFO rules.',
        owner: 'Blood bank',
        status: 'FEFO',
        priority: 'amber',
        nextAction: 'Offer expiring platelets to oncology and emergency before 18:00.',
        evidence: 'Batch numbers, expiry timestamps, release history.'
      }
    ],
    connectedRoutes: [
      { label: 'Operations', href: '/operations' },
      { label: 'Clinical inbox', href: '/clinical-inbox' }
    ]
  },
  sterilization: {
    title: 'Sterilization traceability',
    badge: 'Cycle trace',
    description: 'Trace instrument sets from decontamination to autoclave cycles, release, and OR readiness.',
    icon: Recycle,
    metrics: [
      { label: 'Cycles today', value: '18', detail: '15 released', tone: 'green' },
      { label: 'Failed cycles', value: '1', detail: 'Bowie-Dick retry', tone: 'red' },
      { label: 'OR sets waiting', value: '6', detail: '2 priority', tone: 'amber' },
      { label: 'Trace complete', value: '94%', detail: 'Barcode coverage', tone: 'blue' }
    ],
    lanes: [
      { id: 'cycles', label: 'Cycles', icon: Recycle },
      { id: 'sets', label: 'Instrument sets', icon: ClipboardCheck },
      { id: 'release', label: 'Release', icon: ShieldCheck }
    ],
    items: [
      {
        id: 'ster-cycle',
        lane: 'cycles',
        title: 'Autoclave A cycle failed',
        detail: 'Temperature plateau missed validation threshold for orthopedic tray.',
        owner: 'Sterilization',
        status: 'Failed',
        priority: 'red',
        nextAction: 'Quarantine affected tray and rerun cycle with supervisor sign-off.',
        evidence: 'Cycle graph, load barcode, operator identity.'
      },
      {
        id: 'ster-or',
        lane: 'sets',
        title: 'OR 2 arthroscopy set pending',
        detail: 'Arthroscopy set is washed and waiting for validated sterilization cycle.',
        owner: 'OR 2',
        status: 'Waiting',
        priority: 'amber',
        nextAction: 'Prioritize next validated cycle and notify OR coordinator.',
        evidence: 'Set barcode, procedure schedule, decontamination timestamp.'
      },
      {
        id: 'ster-release',
        lane: 'release',
        title: 'General surgery trays ready',
        detail: 'Four trays are ready for release with full cycle trace.',
        owner: 'Central sterile',
        status: 'Ready',
        priority: 'green',
        nextAction: 'Release trays to sterile storage and close trace.',
        evidence: 'Cycle result, pack indicator, release signature.'
      }
    ],
    connectedRoutes: [
      { label: 'Operations', href: '/operations' },
      { label: 'Purchasing', href: '/purchasing' }
    ]
  },
  nutrition: {
    title: 'Nutrition and meals',
    badge: 'Care support',
    description: 'Coordinate diet orders, allergies, meal delivery, nutrition follow-up, and patient safety flags.',
    icon: Salad,
    metrics: [
      { label: 'Meals planned', value: '312', detail: '3 services', tone: 'green' },
      { label: 'Allergy flags', value: '9', detail: 'Needs double-check', tone: 'red' },
      { label: 'Renal diets', value: '24', detail: 'Dialysis day', tone: 'amber' },
      { label: 'Delivered', value: '82%', detail: 'Lunch round', tone: 'blue' }
    ],
    lanes: [
      { id: 'orders', label: 'Diet orders', icon: ClipboardList },
      { id: 'allergies', label: 'Allergies', icon: AlertTriangle },
      { id: 'delivery', label: 'Delivery', icon: CheckCircle2 }
    ],
    items: [
      {
        id: 'nut-renal',
        lane: 'orders',
        title: 'Karim Bouzid renal meal plan',
        detail: 'Dialysis patient requires potassium-controlled lunch after session.',
        owner: 'Nutrition / Nephrology',
        status: 'Renal diet',
        priority: 'amber',
        nextAction: 'Confirm meal timing with dialysis unit before delivery.',
        evidence: 'Diet order, dialysis schedule, latest potassium result.'
      },
      {
        id: 'nut-allergy',
        lane: 'allergies',
        title: 'Aspirin allergy meal note',
        detail: 'Patient allergy profile has two active alerts requiring kitchen verification.',
        owner: 'Nutrition safety',
        status: 'Double-check',
        priority: 'red',
        nextAction: 'Verify allergy note against patient record and print tray label.',
        evidence: 'Allergy list, tray ticket, kitchen verification.'
      },
      {
        id: 'nut-delivery',
        lane: 'delivery',
        title: '2e Surgery delivery round',
        detail: 'Lunch delivery is 82% complete, with four patients temporarily off ward.',
        owner: 'Meal service',
        status: 'In progress',
        priority: 'blue',
        nextAction: 'Hold trays for off-ward patients and timestamp delivery.',
        evidence: 'Ward round list, tray scans, patient location.'
      }
    ],
    connectedRoutes: [
      { label: 'Patient profiles', href: '/profiles' },
      { label: 'Operations', href: '/operations' }
    ]
  },
  biomedical: {
    title: 'Biomedical equipment',
    badge: 'Maintenance',
    description: 'Track device readiness, preventive maintenance, incident tickets, and replacement devices.',
    icon: Wrench,
    metrics: [
      { label: 'Active devices', value: '486', detail: '22 critical care', tone: 'green' },
      { label: 'Open tickets', value: '8', detail: '2 urgent', tone: 'red' },
      { label: 'PM due', value: '19', detail: 'Next 14 days', tone: 'amber' },
      { label: 'Uptime', value: '99.1%', detail: '30 days', tone: 'blue' }
    ],
    lanes: [
      { id: 'tickets', label: 'Tickets', icon: Wrench },
      { id: 'maintenance', label: 'Maintenance', icon: FileClock },
      { id: 'devices', label: 'Device pool', icon: HeartPulse }
    ],
    items: [
      {
        id: 'bio-monitor',
        lane: 'tickets',
        title: 'ICU monitor outage',
        detail: 'Monitor replacement opened for ICU 04 with sepsis watch patient.',
        owner: 'Biomedical / ICU',
        status: 'Urgent',
        priority: 'red',
        nextAction: 'Assign replacement monitor and close critical ticket after test.',
        evidence: 'Device ticket, ICU bed, replacement barcode, test result.'
      },
      {
        id: 'bio-pump',
        lane: 'maintenance',
        title: 'Infusion pump PM batch',
        detail: 'Seven infusion pumps need preventive maintenance before oncology round.',
        owner: 'Biomedical',
        status: 'Due',
        priority: 'amber',
        nextAction: 'Reserve backup pumps and complete PM checklist.',
        evidence: 'Maintenance schedule, device serials, calibration logs.'
      },
      {
        id: 'bio-device',
        lane: 'devices',
        title: 'Telemetry pool ready',
        detail: 'Six telemetry devices are charged and ready for cardiology step-down.',
        owner: 'Cardiology',
        status: 'Ready',
        priority: 'green',
        nextAction: 'Release devices to cardiology and timestamp assignment.',
        evidence: 'Battery status, device location, patient assignment.'
      }
    ],
    connectedRoutes: [
      { label: 'Device imports', href: '/medical-data/device-imports' },
      { label: 'Operations', href: '/operations' }
    ]
  },
  'sessions-treatments': {
    title: 'Guided sessions and treatments',
    badge: 'Care pathway',
    description: 'Coordinate guided treatment sessions, required clinical steps, approvals, and session evidence.',
    icon: Stethoscope,
    metrics: [
      { label: 'Sessions today', value: '26', detail: '18 completed', tone: 'green' },
      { label: 'Blocked steps', value: '4', detail: 'Needs clinician', tone: 'red' },
      { label: 'Treatment plans', value: '12', detail: 'Active protocols', tone: 'blue' },
      { label: 'Unsigned notes', value: '7', detail: 'Before discharge', tone: 'amber' }
    ],
    lanes: [
      { id: 'planned', label: 'Planned sessions', icon: CalendarClock },
      { id: 'treatment', label: 'Treatment steps', icon: Stethoscope },
      { id: 'signoff', label: 'Sign-off', icon: ClipboardCheck }
    ],
    items: [
      {
        id: 'sess-dialysis',
        lane: 'planned',
        title: 'Dialysis session bundle',
        detail: 'Karim Bouzid has a dialysis session ready with weight, vascular access, and heparin checks.',
        owner: 'Nephrology',
        status: 'Ready',
        priority: 'blue',
        nextAction: 'Start guided dialysis checklist and capture pre-session vitals.',
        evidence: 'Dialysis order, dry weight, access note, medication check.'
      },
      {
        id: 'sess-opht',
        lane: 'treatment',
        title: 'Ophthalmology injection pathway',
        detail: 'Anti-VEGF visit is waiting for consent confirmation and lot trace.',
        owner: 'Ophthalmology',
        status: 'Consent',
        priority: 'amber',
        nextAction: 'Confirm consent, attach medication lot, and open procedure note.',
        evidence: 'Consent status, drug lot, previous OCT, procedure checklist.'
      },
      {
        id: 'sess-note',
        lane: 'signoff',
        title: 'Cardiology session note unsigned',
        detail: 'Structured follow-up note is complete but still needs physician sign-off.',
        owner: 'Cardiology',
        status: 'Unsigned',
        priority: 'red',
        nextAction: 'Review changes and sign note before it is published to portal.',
        evidence: 'Session form, medication changes, patient instructions.'
      }
    ],
    connectedRoutes: [
      { label: 'Specialty forms', href: '/medical-data/specialty-forms' },
      { label: 'Consultations', href: '/medical-data/consultations' }
    ]
  },
  'radiology-pacs': {
    title: 'Radiology and PACS',
    badge: 'Imaging workflow',
    description: 'Track imaging orders, PACS study status, report validation, and document handoff.',
    icon: Monitor,
    metrics: [
      { label: 'Studies today', value: '48', detail: '9 pending report', tone: 'blue' },
      { label: 'Critical findings', value: '2', detail: 'Needs call-back', tone: 'red' },
      { label: 'PACS sync', value: '99.4%', detail: '24h success', tone: 'green' },
      { label: 'Missing metadata', value: '3', detail: 'Modality mapping', tone: 'amber' }
    ],
    lanes: [
      { id: 'orders', label: 'Orders', icon: ClipboardList },
      { id: 'pacs', label: 'PACS studies', icon: Monitor },
      { id: 'reports', label: 'Reports', icon: FileText }
    ],
    items: [
      {
        id: 'rad-ct',
        lane: 'orders',
        title: 'Urgent CT abdomen order',
        detail: 'Emergency patient has contrast screening complete and needs scanner slot assignment.',
        owner: 'Radiology desk',
        status: 'Urgent',
        priority: 'red',
        nextAction: 'Assign CT slot and notify emergency team.',
        evidence: 'Order, allergy screen, creatinine result, triage note.'
      },
      {
        id: 'rad-pacs',
        lane: 'pacs',
        title: 'MRI study metadata repair',
        detail: 'Two MRI studies reached PACS but need modality and accession mapping before publish.',
        owner: 'PACS admin',
        status: 'Repair',
        priority: 'amber',
        nextAction: 'Map missing metadata and replay study event.',
        evidence: 'PACS UID, accession number, failed payload, retry log.'
      },
      {
        id: 'rad-report',
        lane: 'reports',
        title: 'Critical chest X-ray report',
        detail: 'Radiologist flagged pneumothorax result and requires documented clinician call-back.',
        owner: 'Radiology',
        status: 'Critical',
        priority: 'red',
        nextAction: 'Record call-back and route report to clinical inbox.',
        evidence: 'Preliminary report, call-back timestamp, clinician acknowledgement.'
      }
    ],
    connectedRoutes: [
      { label: 'Documents', href: '/documents' },
      { label: 'Integrations', href: '/integrations' }
    ]
  },
  'vitals-monitoring': {
    title: 'Vitals monitoring',
    badge: 'Clinical board',
    description: 'Staff board for abnormal vitals, wearable feeds, nurse checks, and escalation evidence.',
    icon: HeartPulse,
    metrics: [
      { label: 'Active feeds', value: '37', detail: '12 wearables', tone: 'green' },
      { label: 'Escalations', value: '5', detail: '2 high risk', tone: 'red' },
      { label: 'Due checks', value: '14', detail: 'Next hour', tone: 'amber' },
      { label: 'Reviewed', value: '86%', detail: 'Today', tone: 'blue' }
    ],
    lanes: [
      { id: 'alerts', label: 'Alerts', icon: AlertTriangle },
      { id: 'rounds', label: 'Nurse rounds', icon: HeartPulse },
      { id: 'devices', label: 'Device feeds', icon: RadioTower }
    ],
    items: [
      {
        id: 'vit-sepsis',
        lane: 'alerts',
        title: 'Sepsis watch vitals drift',
        detail: 'ICU 04 shows rising heart rate and temperature across the last three readings.',
        owner: 'ICU nursing',
        status: 'Escalate',
        priority: 'red',
        nextAction: 'Notify clinician and attach latest vitals trend to clinical inbox.',
        evidence: 'Vitals trend, bed assignment, last nurse note.'
      },
      {
        id: 'vit-round',
        lane: 'rounds',
        title: 'Post-op vitals check due',
        detail: 'Four post-op patients need 30-minute observation vitals before ward transfer.',
        owner: 'Surgery ward',
        status: 'Due',
        priority: 'amber',
        nextAction: 'Complete observation round and close transfer readiness tasks.',
        evidence: 'Post-op protocol, vitals schedule, transfer checklist.'
      },
      {
        id: 'vit-device',
        lane: 'devices',
        title: 'Wearable oxygen feed paused',
        detail: 'Patient wearable stopped sending SpO2 feed after battery warning.',
        owner: 'Remote monitoring',
        status: 'Paused',
        priority: 'amber',
        nextAction: 'Ask patient to recharge device and mark feed quality issue.',
        evidence: 'Device feed, battery state, patient message.'
      }
    ],
    connectedRoutes: [
      { label: 'Patient signals', href: '/medical-data/wearables' },
      { label: 'Clinical inbox', href: '/clinical-inbox' }
    ]
  },
  insurance: {
    title: 'Insurance reimbursement',
    badge: 'Revenue cycle',
    description: 'Manage payer eligibility, claim packets, reimbursement state, denials, and patient balance handoff.',
    icon: ShieldCheck,
    metrics: [
      { label: 'Claims active', value: '34', detail: '9 submitted', tone: 'blue' },
      { label: 'Denied', value: '3', detail: 'Needs appeal', tone: 'red' },
      { label: 'Recovered', value: '71%', detail: 'Month to date', tone: 'green' },
      { label: 'Missing docs', value: '6', detail: 'Clinical evidence', tone: 'amber' }
    ],
    lanes: [
      { id: 'eligibility', label: 'Eligibility', icon: ShieldCheck },
      { id: 'claims', label: 'Claims', icon: CreditCard },
      { id: 'denials', label: 'Denials', icon: AlertTriangle }
    ],
    items: [
      {
        id: 'ins-elig',
        lane: 'eligibility',
        title: 'Surgery eligibility confirmation',
        detail: 'Planned procedure needs payer eligibility lock before estimate is published.',
        owner: 'Insurance desk',
        status: 'Verify',
        priority: 'amber',
        nextAction: 'Confirm payer coverage and attach eligibility response to bill.',
        evidence: 'Payer response, procedure estimate, patient coverage profile.'
      },
      {
        id: 'ins-claim',
        lane: 'claims',
        title: 'Dialysis claim packet',
        detail: 'Claim is missing physician session note and latest lab evidence.',
        owner: 'Billing / Nephrology',
        status: 'Missing docs',
        priority: 'red',
        nextAction: 'Attach session note and lab panel before claim submission.',
        evidence: 'Claim packet, session note, lab result, payer checklist.'
      },
      {
        id: 'ins-denial',
        lane: 'denials',
        title: 'Imaging denial appeal',
        detail: 'Payer denied MRI reimbursement due to missing prior authorization reference.',
        owner: 'Insurance desk',
        status: 'Appeal',
        priority: 'red',
        nextAction: 'Attach authorization reference and resubmit appeal.',
        evidence: 'Denial reason, authorization reference, radiology report.'
      }
    ],
    connectedRoutes: [
      { label: 'Patient bills', href: '/portal/bills' },
      { label: 'Billing / Odoo', href: '/billing-odoo' }
    ]
  },
  'quality-incidents': {
    title: 'Quality and incidents',
    badge: 'Governance',
    description: 'Dedicated governance queue for incidents, corrective actions, audits, and quality review.',
    icon: AlertTriangle,
    metrics: [
      { label: 'Open incidents', value: '11', detail: '2 severe', tone: 'red' },
      { label: 'CAPA due', value: '5', detail: 'This week', tone: 'amber' },
      { label: 'Closed 30 days', value: '28', detail: 'Avg 4.1 days', tone: 'green' },
      { label: 'Audit readiness', value: '92%', detail: 'Evidence complete', tone: 'blue' }
    ],
    lanes: [
      { id: 'incidents', label: 'Incidents', icon: AlertTriangle },
      { id: 'capa', label: 'CAPA', icon: ClipboardCheck },
      { id: 'reviews', label: 'Review board', icon: ShieldCheck }
    ],
    items: [
      {
        id: 'qual-med',
        lane: 'incidents',
        title: 'Medication near miss',
        detail: 'Pharmacy caught dose mismatch before administration; incident needs quality classification.',
        owner: 'Quality / Pharmacy',
        status: 'Classify',
        priority: 'red',
        nextAction: 'Classify severity, attach prescription evidence, and assign owner.',
        evidence: 'Prescription, pharmacy validation note, medication safety checklist.'
      },
      {
        id: 'qual-capa',
        lane: 'capa',
        title: 'Sterilization CAPA due',
        detail: 'Autoclave failure corrective action is due for supervisor verification.',
        owner: 'Quality / Sterilization',
        status: 'Due',
        priority: 'amber',
        nextAction: 'Verify corrective action and close CAPA evidence.',
        evidence: 'Cycle graph, CAPA record, supervisor sign-off.'
      },
      {
        id: 'qual-board',
        lane: 'reviews',
        title: 'Monthly morbidity review',
        detail: 'Three cases are ready for governance board review with evidence packets attached.',
        owner: 'Clinical governance',
        status: 'Ready',
        priority: 'blue',
        nextAction: 'Schedule review board and publish anonymized actions.',
        evidence: 'Case packets, attendance list, action register.'
      }
    ],
    connectedRoutes: [
      { label: 'Operations', href: '/operations' },
      { label: 'Surveillance', href: '/surveillance' }
    ]
  },
  'audit-access-log': {
    title: 'Audit and access log',
    badge: 'Trust evidence',
    description: 'Patient-visible access events and staff audit workflow for sensitive record activity.',
    icon: Activity,
    metrics: [
      { label: 'Access events', value: '142', detail: 'Last 7 days', tone: 'blue' },
      { label: 'Patient reviews', value: '6', detail: 'Shared views', tone: 'green' },
      { label: 'Unusual access', value: '2', detail: 'Needs review', tone: 'red' },
      { label: 'Exports', value: '9', detail: 'Audited', tone: 'amber' }
    ],
    lanes: [
      { id: 'patient', label: 'Patient log', icon: Activity },
      { id: 'staff', label: 'Staff review', icon: ShieldCheck },
      { id: 'exports', label: 'Exports', icon: FileClock }
    ],
    items: [
      {
        id: 'audit-view',
        lane: 'patient',
        title: 'Patient viewed lab result',
        detail: 'Patient opened latest lab result and shared it with family helper.',
        owner: 'Patient portal',
        status: 'Visible',
        priority: 'green',
        nextAction: 'Keep event visible in patient access log with share details.',
        evidence: 'User identity, timestamp, document ID, share recipient.'
      },
      {
        id: 'audit-unusual',
        lane: 'staff',
        title: 'Unusual after-hours chart access',
        detail: 'Record was opened after-hours by a staff member outside assigned care team.',
        owner: 'Privacy officer',
        status: 'Review',
        priority: 'red',
        nextAction: 'Confirm treatment relationship or open privacy incident.',
        evidence: 'Access event, staff role, care-team assignment, reason code.'
      },
      {
        id: 'audit-export',
        lane: 'exports',
        title: 'Insurance export packet',
        detail: 'Claim packet export includes documents, diagnosis, and session notes.',
        owner: 'Billing audit',
        status: 'Audited',
        priority: 'amber',
        nextAction: 'Retain export receipt and payer destination in audit trail.',
        evidence: 'Export receipt, payer ID, included document list.'
      }
    ],
    connectedRoutes: [
      { label: 'History', href: '/history' },
      { label: 'Security', href: '/portal/security' }
    ]
  },
  'forms-protocols': {
    title: 'Forms and protocols',
    badge: 'Protocol builder',
    description: 'Configure structured forms, care protocols, required fields, role access, and publication state.',
    icon: FileText,
    metrics: [
      { label: 'Published forms', value: '18', detail: '6 specialties', tone: 'green' },
      { label: 'Draft protocols', value: '5', detail: 'Needs review', tone: 'amber' },
      { label: 'Required fields', value: '126', detail: 'Mapped', tone: 'blue' },
      { label: 'Breaking changes', value: '1', detail: 'Admin review', tone: 'red' }
    ],
    lanes: [
      { id: 'builder', label: 'Builder', icon: FileText },
      { id: 'protocols', label: 'Protocols', icon: ClipboardList },
      { id: 'publish', label: 'Publication', icon: ShieldCheck }
    ],
    items: [
      {
        id: 'form-dialysis',
        lane: 'builder',
        title: 'Dialysis session form version',
        detail: 'New vascular access field is ready but requires mapping to session summary.',
        owner: 'Clinical admin',
        status: 'Draft',
        priority: 'amber',
        nextAction: 'Map field to summary output and test guided session.',
        evidence: 'Form version, field schema, test patient output.'
      },
      {
        id: 'form-sepsis',
        lane: 'protocols',
        title: 'Sepsis triage protocol',
        detail: 'Protocol rule set is approved clinically and waiting for admin publication.',
        owner: 'Clinical governance',
        status: 'Approved',
        priority: 'green',
        nextAction: 'Publish protocol to emergency and inpatient departments.',
        evidence: 'Approval record, rule set, impacted units.'
      },
      {
        id: 'form-breaking',
        lane: 'publish',
        title: 'Ophthalmology breaking change',
        detail: 'Removing old retinal field would affect two existing reports and needs migration approval.',
        owner: 'System admin',
        status: 'Review',
        priority: 'red',
        nextAction: 'Approve migration or keep deprecated field hidden from new sessions.',
        evidence: 'Schema diff, impacted reports, migration preview.'
      }
    ],
    connectedRoutes: [
      { label: 'Specialty forms', href: '/medical-data/specialty-forms' },
      { label: 'Facility setup', href: '/facility-setup' }
    ]
  },
  'hr-payroll': {
    title: 'HR and payroll',
    badge: 'Administration',
    description: 'Manage staff presence, leave, credential checks, payroll exceptions, and staffing risk.',
    icon: UserCog,
    metrics: [
      { label: 'Staff present', value: '574/620', detail: '28 on leave', tone: 'green' },
      { label: 'Coverage gaps', value: '4', detail: 'Night shift', tone: 'red' },
      { label: 'Payroll exceptions', value: '12', detail: 'Needs review', tone: 'amber' },
      { label: 'Credentials due', value: '7', detail: '30 days', tone: 'blue' }
    ],
    lanes: [
      { id: 'staffing', label: 'Staffing', icon: UserCog },
      { id: 'payroll', label: 'Payroll', icon: CreditCard },
      { id: 'credentials', label: 'Credentials', icon: ShieldCheck }
    ],
    items: [
      {
        id: 'hr-night',
        lane: 'staffing',
        title: 'Night shift ICU coverage',
        detail: 'ICU night shift has one nurse shortage against planned acuity.',
        owner: 'HR / Nursing',
        status: 'Coverage gap',
        priority: 'red',
        nextAction: 'Offer float pool coverage or approve overtime before 18:00.',
        evidence: 'Roster, acuity board, leave requests.'
      },
      {
        id: 'hr-payroll',
        lane: 'payroll',
        title: 'Overtime exceptions',
        detail: 'Twelve overtime lines need manager approval before payroll export.',
        owner: 'Payroll',
        status: 'Approval',
        priority: 'amber',
        nextAction: 'Route exceptions to ward managers and lock approved lines.',
        evidence: 'Timesheets, approvals, payroll export batch.'
      },
      {
        id: 'hr-credential',
        lane: 'credentials',
        title: 'Credential renewal due',
        detail: 'Seven clinical credentials expire in the next 30 days.',
        owner: 'HR compliance',
        status: 'Due soon',
        priority: 'amber',
        nextAction: 'Notify staff and prevent expired credentials from assignment.',
        evidence: 'Credential dates, staff profile, assignment policy.'
      }
    ],
    connectedRoutes: [
      { label: 'Members', href: '/members' },
      { label: 'Users', href: '/admin/users' }
    ]
  },
  purchasing: {
    title: 'Purchasing',
    badge: 'Supply chain',
    description: 'Coordinate requisitions, purchase orders, supplier status, and Odoo purchasing handoff.',
    icon: ShoppingCart,
    metrics: [
      { label: 'Open orders', value: '18', detail: '3 urgent', tone: 'amber' },
      { label: 'Pending approval', value: '6', detail: 'Odoo queue', tone: 'red' },
      { label: 'Received today', value: '11', detail: 'Dock scanned', tone: 'green' },
      { label: 'Spend 30 days', value: '2.8M DA', detail: 'Clinical supply', tone: 'blue' }
    ],
    lanes: [
      { id: 'requisitions', label: 'Requisitions', icon: ClipboardList },
      { id: 'orders', label: 'Orders', icon: ShoppingCart },
      { id: 'receiving', label: 'Receiving', icon: PackageCheck }
    ],
    items: [
      {
        id: 'pur-heparin',
        lane: 'requisitions',
        title: 'Heparin urgent reorder',
        detail: 'Ward stock is under threshold and pharmacy forecast flags 36h stock-out.',
        owner: 'Purchasing / Pharmacy',
        status: 'Urgent',
        priority: 'red',
        nextAction: 'Approve urgent purchase order and notify supplier.',
        evidence: 'Stock level, consumption forecast, supplier quote.'
      },
      {
        id: 'pur-odoo',
        lane: 'orders',
        title: 'Odoo approval queue',
        detail: 'Six purchase orders are waiting for accounting approval.',
        owner: 'Purchasing',
        status: 'Approval',
        priority: 'amber',
        nextAction: 'Resolve missing cost center and push approvals.',
        evidence: 'PO batch, supplier, Odoo approval state.'
      },
      {
        id: 'pur-dock',
        lane: 'receiving',
        title: 'Dock receiving scan',
        detail: 'Eleven deliveries received today need lot and expiry confirmation.',
        owner: 'Receiving dock',
        status: 'Scan lot',
        priority: 'blue',
        nextAction: 'Scan lots, confirm expiry, and update stock movements.',
        evidence: 'Delivery note, lot scan, stock movement.'
      }
    ],
    connectedRoutes: [
      { label: 'Stock / pharmacy', href: '/stock-pharmacy' },
      { label: 'Billing / Odoo', href: '/billing-odoo' }
    ]
  },
  'multi-facility': {
    title: 'Multi-facility',
    badge: 'Network view',
    description: 'Compare facility load, referral pressure, transfers, service readiness, and governance signals.',
    icon: Building2,
    metrics: [
      { label: 'Facilities', value: '4', detail: '3 live · 1 pilot', tone: 'green' },
      { label: 'Transfers', value: '9', detail: '2 urgent', tone: 'red' },
      { label: 'Occupancy spread', value: '69-85%', detail: 'Critical care high', tone: 'amber' },
      { label: 'Shared protocols', value: '12', detail: 'Network standard', tone: 'blue' }
    ],
    lanes: [
      { id: 'facilities', label: 'Facilities', icon: Building2 },
      { id: 'transfers', label: 'Transfers', icon: ArrowRight },
      { id: 'governance', label: 'Governance', icon: ShieldCheck }
    ],
    items: [
      {
        id: 'mf-icu',
        lane: 'facilities',
        title: 'ICU pressure across network',
        detail: 'Main site ICU is 85% occupied while north clinic has two available monitored beds.',
        owner: 'Network command',
        status: 'Rebalance',
        priority: 'red',
        nextAction: 'Review transfer candidates and ambulance availability.',
        evidence: 'Bed boards, transfer queue, facility capacity.'
      },
      {
        id: 'mf-referral',
        lane: 'transfers',
        title: 'Dialysis referral queue',
        detail: 'Three dialysis referrals need slot allocation across two facilities.',
        owner: 'Nephrology network',
        status: 'Allocate',
        priority: 'amber',
        nextAction: 'Assign slots and notify patient portal.',
        evidence: 'Referral notes, dialysis capacity, appointment list.'
      },
      {
        id: 'mf-protocol',
        lane: 'governance',
        title: 'Protocol rollout',
        detail: 'Sepsis triage protocol is ready for network-wide publication.',
        owner: 'Clinical governance',
        status: 'Ready',
        priority: 'green',
        nextAction: 'Publish protocol and track adoption per facility.',
        evidence: 'Protocol version, approvers, facility adoption log.'
      }
    ],
    connectedRoutes: [
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'Surveillance', href: '/surveillance' }
    ]
  },
  integrations: {
    title: 'Integrations',
    badge: 'Configuration',
    description: 'Monitor Odoo, PACS, lab, device, and sterilization interfaces with retry and audit evidence.',
    icon: PlugZap,
    metrics: [
      { label: 'Connected', value: '4/5', detail: 'One configuring', tone: 'amber' },
      { label: 'Sync success', value: '99.2%', detail: '24h', tone: 'green' },
      { label: 'Failed events', value: '2', detail: 'Needs retry', tone: 'red' },
      { label: 'Last sync', value: '4m', detail: 'Odoo and lab', tone: 'blue' }
    ],
    lanes: [
      { id: 'interfaces', label: 'Interfaces', icon: PlugZap },
      { id: 'failures', label: 'Failures', icon: AlertTriangle },
      { id: 'audit', label: 'Audit', icon: FileClock }
    ],
    items: [
      {
        id: 'int-odoo',
        lane: 'interfaces',
        title: 'Odoo ERP connected',
        detail: 'Billing export and invoice status import are active for pilot workflow.',
        owner: 'Integration admin',
        status: 'Connected',
        priority: 'green',
        nextAction: 'Monitor invoice status callback and conflict log.',
        evidence: 'API status, last sync, integration key.'
      },
      {
        id: 'int-ster',
        lane: 'interfaces',
        title: 'Sterilization interface configuring',
        detail: 'Sterilization trace API is configured but not yet production released.',
        owner: 'Admin / Sterilization',
        status: 'Configuring',
        priority: 'amber',
        nextAction: 'Complete test cycle and sign release checklist.',
        evidence: 'Endpoint status, test cycle, release checklist.'
      },
      {
        id: 'int-fail',
        lane: 'failures',
        title: 'PACS retry required',
        detail: 'Two imaging metadata pushes failed because modality code was missing.',
        owner: 'Radiology / IT',
        status: 'Retry',
        priority: 'red',
        nextAction: 'Map missing modality code and replay failed events.',
        evidence: 'Failed payload, mapper version, retry history.'
      }
    ],
    connectedRoutes: [
      { label: 'Billing / Odoo', href: '/billing-odoo' },
      { label: 'Documents', href: '/documents' }
    ]
  },
  'facility-setup': {
    title: 'Facility setup',
    badge: 'Configuration',
    description: 'Configure facility identity, units, beds, services, hours, and operational defaults.',
    icon: Building,
    metrics: [
      { label: 'Units configured', value: '12', detail: '6 inpatient', tone: 'green' },
      { label: 'Beds mapped', value: '300', detail: '224 occupied', tone: 'blue' },
      { label: 'Open setup tasks', value: '5', detail: 'Needs admin', tone: 'amber' },
      { label: 'Policy checks', value: '2', detail: 'Security', tone: 'red' }
    ],
    lanes: [
      { id: 'identity', label: 'Identity', icon: Building },
      { id: 'units', label: 'Units and beds', icon: Bed },
      { id: 'policies', label: 'Policies', icon: Settings }
    ],
    items: [
      {
        id: 'fac-identity',
        lane: 'identity',
        title: 'Facility identity review',
        detail: 'Public facility name, timezone, and billing identity need final admin review.',
        owner: 'System admin',
        status: 'Review',
        priority: 'amber',
        nextAction: 'Confirm identity fields before production rollout.',
        evidence: 'Facility profile, billing identity, locale settings.'
      },
      {
        id: 'fac-beds',
        lane: 'units',
        title: 'Bed map validation',
        detail: 'Three reserved beds need service assignment before bed board lock.',
        owner: 'Operations admin',
        status: 'Validate',
        priority: 'amber',
        nextAction: 'Assign reserved beds to services and publish bed map.',
        evidence: 'Unit list, bed map, reserved bed policy.'
      },
      {
        id: 'fac-policy',
        lane: 'policies',
        title: 'Production security policy',
        detail: 'Two facility policies require sign-off before patient portal production access.',
        owner: 'Security admin',
        status: 'Sign-off',
        priority: 'red',
        nextAction: 'Approve retention and incident response policies.',
        evidence: 'Policy checklist, approver, audit log.'
      }
    ],
    connectedRoutes: [
      { label: 'Users', href: '/admin/users' },
      { label: 'Security', href: '/portal/security' }
    ]
  },
  'patient-bills': {
    title: 'Patient bills',
    badge: 'Patient portal',
    description: 'Patient-facing invoices, insurance status, payment state, receipts, and billing documents.',
    icon: CreditCard,
    metrics: [
      { label: 'Open balance', value: '210K DA', detail: '2 invoices', tone: 'amber' },
      { label: 'Insurance share', value: '71%', detail: 'Recovery estimate', tone: 'green' },
      { label: 'Paid invoices', value: '8', detail: 'Last 12 months', tone: 'blue' },
      { label: 'Receipts ready', value: '4', detail: 'Downloadable', tone: 'teal' }
    ],
    lanes: [
      { id: 'open', label: 'Open bills', icon: CreditCard },
      { id: 'insurance', label: 'Insurance', icon: ShieldCheck },
      { id: 'receipts', label: 'Receipts', icon: FileClock }
    ],
    items: [
      {
        id: 'bill-open',
        lane: 'open',
        title: 'Invoice F-2025-3842',
        detail: 'Surgery admission invoice is waiting for insurance recovery confirmation.',
        owner: 'Billing office',
        status: 'Insurance pending',
        priority: 'amber',
        nextAction: 'Show patient amount after insurance confirmation.',
        evidence: 'Invoice, insurer status, admission summary.'
      },
      {
        id: 'bill-claim',
        lane: 'insurance',
        title: 'Insurance recovery at 71%',
        detail: 'Claim has been accepted and awaits final reimbursement reference.',
        owner: 'Insurance desk',
        status: 'Accepted',
        priority: 'green',
        nextAction: 'Attach reimbursement reference to patient bill.',
        evidence: 'Claim number, accepted amount, payer response.'
      },
      {
        id: 'bill-receipt',
        lane: 'receipts',
        title: 'Receipt pack ready',
        detail: 'Four receipts can be downloaded or shared with a helper.',
        owner: 'Patient portal',
        status: 'Ready',
        priority: 'blue',
        nextAction: 'Publish receipt pack to portal documents.',
        evidence: 'Receipt PDFs, billing ledger, patient access.'
      }
    ],
    connectedRoutes: [
      { label: 'Billing / Odoo', href: '/billing-odoo' },
      { label: 'Documents', href: '/documents' }
    ]
  },
  'patient-messages': {
    title: 'Patient messages',
    badge: 'Patient portal',
    description: 'Secure patient conversations, care-team replies, attachments, and follow-up tasks.',
    icon: MessageCircle,
    metrics: [
      { label: 'Unread', value: '2', detail: 'Needs reply', tone: 'red' },
      { label: 'Care-team threads', value: '4', detail: 'Active', tone: 'blue' },
      { label: 'Attachments', value: '3', detail: 'Patient files', tone: 'teal' },
      { label: 'Avg response', value: '4h', detail: 'Last 7 days', tone: 'green' }
    ],
    lanes: [
      { id: 'inbox', label: 'Inbox', icon: MessageCircle },
      { id: 'followup', label: 'Follow-up', icon: ClipboardList },
      { id: 'attachments', label: 'Attachments', icon: FileClock }
    ],
    items: [
      {
        id: 'msg-result',
        lane: 'inbox',
        title: 'Blood result question',
        detail: 'Patient asks whether borderline glucose result needs a medication change.',
        owner: 'Dr. Benali',
        status: 'Unread',
        priority: 'red',
        nextAction: 'Reply with reviewed result summary and next appointment guidance.',
        evidence: 'Lab result, medication list, appointment schedule.'
      },
      {
        id: 'msg-follow',
        lane: 'followup',
        title: 'Prescription renewal follow-up',
        detail: 'Patient confirmed pharmacy pickup and needs next refill reminder.',
        owner: 'Care coordinator',
        status: 'Follow-up',
        priority: 'amber',
        nextAction: 'Schedule refill reminder and close patient message.',
        evidence: 'Prescription, pharmacy status, patient confirmation.'
      },
      {
        id: 'msg-attach',
        lane: 'attachments',
        title: 'Uploaded external report',
        detail: 'Patient attached an outside pulmonology report for clinic review.',
        owner: 'Clinical inbox',
        status: 'Attached',
        priority: 'blue',
        nextAction: 'Route attachment to clinical inbox OCR review.',
        evidence: 'Uploaded file, patient message, OCR queue.'
      }
    ],
    connectedRoutes: [
      { label: 'Clinical inbox', href: '/clinical-inbox' },
      { label: 'Documents', href: '/documents' }
    ]
  }
};

export const DepartmentWorkflowPage = ({ moduleKey }: { moduleKey: DepartmentModuleKey }) => {
  const baseConfig = moduleConfigs[moduleKey];
  const isDemo = isDemoSessionActive();
  const usesPersistentModule = !isDemo && moduleKey !== 'patient-bills' && moduleKey !== 'patient-messages';
  const moduleQuery = useQuery(orpc.departmentModules.getModule.queryOptions({ input: { key: moduleKey }, enabled: usesPersistentModule }));
  const transition = useMutation(orpc.departmentModules.transitionWorkItem.mutationOptions({ onSuccess: async () => {
    await queryClient.invalidateQueries(orpc.departmentModules.getModule.queryOptions({ input: { key: moduleKey } }));
  } }));
  const createItem = useMutation(orpc.departmentModules.createWorkItem.mutationOptions({ onSuccess: async () => {
    await queryClient.invalidateQueries(orpc.departmentModules.getModule.queryOptions({ input: { key: moduleKey } }));
    setCreating(false); setNewTitle(''); setNewDetail(''); setNewNextAction(''); setNewEvidence('');
  } }));
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDetail, setNewDetail] = useState('');
  const [newNextAction, setNewNextAction] = useState('');
  const [newEvidence, setNewEvidence] = useState('');
  const [newLane, setNewLane] = useState('work');
  const [newPriority, setNewPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'>('MEDIUM');
  const persisted = moduleQuery.data as any;
  const config = useMemo<ModuleConfig>(() => {
    if (!usesPersistentModule || !persisted) return baseConfig;
    const configuration = persisted.module.configuration && typeof persisted.module.configuration === 'object' ? persisted.module.configuration : {};
    const configuredLanes = Array.isArray(configuration.lanes) ? configuration.lanes : [];
    const configuredRoutes = Array.isArray(configuration.connectedRoutes) ? configuration.connectedRoutes : [];
    return {
      title: persisted.module.title,
      badge: persisted.department.kind,
      description: persisted.module.description,
      icon: baseConfig.icon,
      metrics: persisted.metrics.map((metric: any) => ({ label: metric.label, value: metric.value, detail: metric.detail, tone: toTone(metric.tone) })),
      lanes: configuredLanes.map((lane: any) => ({ id: String(lane.id), label: String(lane.label), icon: baseConfig.icon })),
      items: persisted.workItems.map((item: any) => ({ id: item.id, lane: item.lane, title: item.title, detail: item.detail,
        owner: item.owner, status: titleCase(item.status), priority: priorityTone(item.priority), nextAction: item.nextAction,
        evidence: item.evidence, completed: item.status === 'COMPLETED', lockVersion: item.lockVersion })),
      connectedRoutes: configuredRoutes.filter((route: any) => route && typeof route.label === 'string' && typeof route.href === 'string')
    };
  }, [baseConfig, persisted, usesPersistentModule]);
  const ModuleIcon = config.icon;
  const [selectedLane, setSelectedLane] = useState('all');
  const [query, setQuery] = useState('');
  const [selectedItemId, setSelectedItemId] = useState(config.items[0]?.id ?? '');
  const [doneIds, setDoneIds] = useState<string[]>([]);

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

  const toggleDone = () => {
    if (!selectedItem) return;
    if (usesPersistentModule && selectedItem.lockVersion) {
      transition.mutate({ moduleKey, workItemId: selectedItem.id, expectedLockVersion: selectedItem.lockVersion,
        status: selectedItem.completed ? 'OPEN' : 'COMPLETED' });
      return;
    }
    setDoneIds((current) => current.includes(selectedItem.id) ? current.filter((id) => id !== selectedItem.id) : [...current, selectedItem.id]);
  };

  if (usesPersistentModule && moduleQuery.isLoading) return <div className='p-8 text-sm text-muted-foreground'>Loading department module…</div>;
  if (usesPersistentModule && moduleQuery.isError) return <div className='mx-auto max-w-xl rounded-xl border border-amber-200 bg-amber-50 p-6'><h1 className='font-semibold'>Department module not installed</h1><p className='mt-2 text-sm text-amber-900/75'>Ask a hospital administrator to create the facility hierarchy, assign this department, and install the {moduleKey} module.</p></div>;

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
            {usesPersistentModule ? <Button type='button' variant='outline' onClick={() => setCreating(current => !current)}>{creating ? 'Cancel new item' : 'New work item'}</Button> : null}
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

      {usesPersistentModule && creating ? <form className='grid gap-3 rounded-lg border border-primary/30 bg-card p-4 md:grid-cols-2' onSubmit={event => { event.preventDefault(); createItem.mutate({ moduleKey, title: newTitle, detail: newDetail, lane: newLane, owner: 'Department team', priority: newPriority, nextAction: newNextAction, evidence: newEvidence }); }}><label className='text-sm font-medium'>Title<input className='mt-1.5 w-full rounded-md border border-border bg-background px-3 py-2 font-normal' value={newTitle} required onChange={event => setNewTitle(event.target.value)} /></label><label className='text-sm font-medium'>Lane<select className='mt-1.5 w-full rounded-md border border-border bg-background px-3 py-2 font-normal' value={newLane} onChange={event => setNewLane(event.target.value)}>{config.lanes.length ? config.lanes.map(lane => <option key={lane.id} value={lane.id}>{lane.label}</option>) : <option value='work'>Work</option>}</select></label><label className='text-sm font-medium'>Detail<textarea className='mt-1.5 min-h-24 w-full rounded-md border border-border bg-background p-2 font-normal' value={newDetail} onChange={event => setNewDetail(event.target.value)} /></label><label className='text-sm font-medium'>Next action<textarea className='mt-1.5 min-h-24 w-full rounded-md border border-border bg-background p-2 font-normal' value={newNextAction} onChange={event => setNewNextAction(event.target.value)} /></label><label className='text-sm font-medium'>Evidence required<input className='mt-1.5 w-full rounded-md border border-border bg-background px-3 py-2 font-normal' value={newEvidence} onChange={event => setNewEvidence(event.target.value)} /></label><label className='text-sm font-medium'>Priority<select className='mt-1.5 w-full rounded-md border border-border bg-background px-3 py-2 font-normal' value={newPriority} onChange={event => setNewPriority(event.target.value as typeof newPriority)}>{['LOW','MEDIUM','HIGH','URGENT'].map(priority => <option key={priority}>{priority}</option>)}</select></label><Button type='submit' disabled={!newTitle || createItem.isPending}>{createItem.isPending ? 'Creating…' : 'Create persistent work item'}</Button></form> : null}

      <section className='grid gap-3 sm:grid-cols-2 xl:grid-cols-4' aria-label={`${config.title} summary`}>
        {config.metrics.map((metric) => (
          <MetricCard key={metric.label} metric={metric} icon={config.icon} />
        ))}
      </section>

      <section className='grid gap-5 xl:grid-cols-[230px_minmax(0,1fr)_340px]'>
        <aside className='rounded-lg border border-border bg-card p-3 shadow-sm'>
          <div className='text-xs font-semibold text-muted-foreground'>Module lanes</div>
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
              <h2 className='text-lg font-semibold tracking-tight'>Work queue</h2>
              <p className='mt-1 text-sm text-muted-foreground'>Search, select, and close the operational item.</p>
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
                      {item.completed || doneIds.includes(item.id) ? <Badge variant='green'>Done</Badge> : null}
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
                <Badge variant={selectedItem.completed || doneIds.includes(selectedItem.id) ? 'green' : 'secondary'}>
                  {selectedItem.completed || doneIds.includes(selectedItem.id) ? 'Done' : 'Open'}
                </Badge>
              </div>
              <div className='mt-5 space-y-3'>
                <DetailBlock label='Detail' value={selectedItem.detail} />
                <DetailBlock label='Next action' value={selectedItem.nextAction} />
                <DetailBlock label='Evidence' value={selectedItem.evidence} />
              </div>
              <Button className='mt-5 w-full rounded-lg' onClick={toggleDone} disabled={transition.isPending}>
                <CheckCircle2 aria-hidden='true' className='size-4' />
                {selectedItem.completed || doneIds.includes(selectedItem.id) ? 'Reopen item' : 'Mark done'}
              </Button>
              {transition.isError ? <p role='alert' className='mt-3 text-sm text-red-700'>The item changed before the update was saved. Reload and try again.</p> : null}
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

const MetricCard = ({ metric, icon: Icon }: { metric: ModuleMetric; icon: LucideIcon }) => (
  <div className='min-h-32 rounded-lg border border-border bg-card p-4 shadow-sm'>
    <div className='flex items-start justify-between gap-3'>
      <div className='min-w-0'>
        <div className='line-clamp-2 text-sm font-medium leading-5 text-muted-foreground'>{metric.label}</div>
        <div className='mt-3 text-3xl font-semibold tracking-tight tabular-nums'>{metric.value}</div>
        <div className={cn('mt-1 text-sm font-semibold', toneText(metric.tone ?? 'gray'))}>{metric.detail}</div>
      </div>
      <span className='inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/35 text-primary'>
        <Icon aria-hidden='true' className='size-4' />
      </span>
    </div>
  </div>
);

const DetailBlock = ({ label, value }: { label: string; value: string }) => (
  <div className='rounded-lg border border-border bg-muted/15 p-3 text-sm'>
    <div className='text-xs font-semibold uppercase text-muted-foreground'>{label}</div>
    <div className='mt-1 leading-6'>{value}</div>
  </div>
);

export const DepartmentProgress = ({ label, pct, tone }: { label: string; pct: number; tone: Tone }) => (
  <div>
    <div className='flex items-center justify-between gap-3 text-sm'>
      <span className='truncate text-muted-foreground'>{label}</span>
      <span className='font-semibold tabular-nums'>{pct}%</span>
    </div>
    <div className='mt-2 h-2 rounded-full bg-muted'>
      <div className={cn('h-2 rounded-full', progressFill(tone))} style={{ width: `${pct}%` }} />
    </div>
  </div>
);

export type { DepartmentModuleKey };

const toTone = (value: string): Tone => ['red', 'amber', 'green', 'blue', 'teal', 'gray'].includes(value) ? value as Tone : 'gray';
const priorityTone = (value: string): Tone => value === 'URGENT' ? 'red' : value === 'HIGH' ? 'amber' : value === 'MEDIUM' ? 'blue' : 'gray';
const titleCase = (value: string) => value.toLowerCase().replaceAll('_', ' ').replace(/\b\w/g, letter => letter.toUpperCase());
