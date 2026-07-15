export type WorkflowQueueItem = {
  id: string;
  title: string;
  patient: string;
  specialty: string;
  clinic: string;
  currentStep: string;
  nextAction: string;
  owner: string;
  status: 'ACTIVE' | 'WAITING' | 'BLOCKED' | 'COMPLETED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  dueLabel: string;
  updatedLabel: string;
  lockVersion: number;
};

export const demoWorkflowRuns: WorkflowQueueItem[] = [
  {
    id: 'demo-cardio-follow-up', title: 'Cardiology follow-up', patient: 'Maya Chen', specialty: 'Cardiology',
    clinic: 'Medic.pub Heart Clinic', currentStep: 'Clinical review', nextAction: 'Review changes and sign the follow-up',
    owner: 'Dr. Amara Okafor', status: 'ACTIVE', priority: 'HIGH', dueLabel: 'Due today · 14:30',
    updatedLabel: '12 minutes ago', lockVersion: 3
  },
  {
    id: 'demo-chiro-reassessment', title: 'Chiropractic care plan', patient: 'Liam Martin', specialty: 'Chiropractic',
    clinic: 'Medic.pub Mobility Clinic', currentStep: 'Outcome reassessment', nextAction: 'Record function and pain score',
    owner: 'Jordan Lee, DC', status: 'ACTIVE', priority: 'MEDIUM', dueLabel: 'Due today · 16:00',
    updatedLabel: '38 minutes ago', lockVersion: 2
  },
  {
    id: 'demo-result-review', title: 'Diagnostic result review', patient: 'Sofia Tremblay', specialty: 'Cardiology',
    clinic: 'Medic.pub Heart Clinic', currentStep: 'Awaiting external result', nextAction: 'Confirm the laboratory report arrived',
    owner: 'Cardiology nurse', status: 'WAITING', priority: 'MEDIUM', dueLabel: 'Due tomorrow',
    updatedLabel: 'Yesterday · 15:42', lockVersion: 4
  },
  {
    id: 'demo-referral-blocked', title: 'Specialist referral', patient: 'Noah Williams', specialty: 'General medicine',
    clinic: 'Medic.pub Family Clinic', currentStep: 'Referral package', nextAction: 'Resolve missing consent',
    owner: 'Unassigned', status: 'BLOCKED', priority: 'URGENT', dueLabel: 'Overdue · 1 day',
    updatedLabel: 'Yesterday · 09:08', lockVersion: 2
  },
  {
    id: 'demo-care-plan-complete', title: 'Osteopathy care plan', patient: 'Emma Roy', specialty: 'Osteopathy',
    clinic: 'Medic.pub Mobility Clinic', currentStep: 'Complete', nextAction: 'No action required',
    owner: 'Alex Morgan, DO', status: 'COMPLETED', priority: 'LOW', dueLabel: 'Completed Jul 8',
    updatedLabel: '2 days ago', lockVersion: 6
  },
  {
    id: 'demo-vad-follow-up', title: 'VAD guided follow-up', patient: 'Mehdi Belkacem', specialty: 'Cardiology · FlexCare',
    clinic: 'Medic.pub Heart Clinic', currentStep: 'Antithrombotic review', nextAction: 'Review treatment changes and pump evidence',
    owner: 'Dr. Amara Okafor', status: 'ACTIVE', priority: 'HIGH', dueLabel: 'Due today · 15:15',
    updatedLabel: '8 minutes ago', lockVersion: 5
  },
  {
    id: 'demo-hemodialysis-session', title: 'Hemodialysis guided session', patient: 'Karim Bouzid', specialty: 'Nephrology · FlexCare',
    clinic: 'Medic.pub Renal Clinic', currentStep: 'Session monitoring', nextAction: 'Record treatment observations and adverse events',
    owner: 'Dialysis care team', status: 'ACTIVE', priority: 'MEDIUM', dueLabel: 'In progress · ends 13:15',
    updatedLabel: '4 minutes ago', lockVersion: 4
  },
  {
    id: 'demo-pharmacology-referral', title: 'External pharmacology examination', patient: 'Amina Diallo', specialty: 'Clinical pharmacology · Partner referral',
    clinic: 'Medic.pub Precision Lab', currentStep: 'Receipt and digitization', nextAction: 'Verify specimen receipt and OCR-extracted request documents',
    owner: 'Laboratory technician', status: 'ACTIVE', priority: 'HIGH', dueLabel: 'Due today · 13:45',
    updatedLabel: '6 minutes ago', lockVersion: 4
  }
];

export const demoWorkflowDetail = {
  steps: [
    { key: 'prepare', title: 'Prepare chart', status: 'COMPLETED' },
    { key: 'review', title: 'Clinical review', status: 'READY' },
    { key: 'instructions', title: 'Patient instructions', status: 'PENDING' },
    { key: 'complete', title: 'Close follow-up', status: 'PENDING' }
  ],
  lastAppointment: {
    date: 'June 12, 2026', reason: 'Hypertension follow-up', clinician: 'Dr. Amara Okafor'
  },
  changes: [
    { label: 'New', text: 'Two home blood-pressure readings were added after the last appointment.', source: 'Home monitoring · Jul 9' },
    { label: 'Updated', text: 'Medication reconciliation was completed by the patient.', source: 'Patient portal · Jul 8' },
    { label: 'New', text: 'A laboratory report was received and is awaiting clinical review.', source: 'Lab interface · Jul 7' }
  ],
  evidence: ['Signed encounter · Jun 12', 'Home monitoring summary · Jul 9', 'Laboratory report · Jul 7'],
  activity: ['Chart prepared by Cardiology nurse · 12 min ago', 'Laboratory report linked · Jul 7', 'Workflow started · Jun 12'],
  action: { action: 'sign', label: 'Complete clinical review' }
};

export const demoWorkflowDetails: Record<string, typeof demoWorkflowDetail> = {
  'demo-vad-follow-up': {
    steps: [
      { key: 'device_and_vitals', title: 'Device parameters and vitals', status: 'COMPLETED' },
      { key: 'risk_review', title: 'Bleeding and thrombosis risk', status: 'COMPLETED' },
      { key: 'treatment_review', title: 'Antithrombotic review', status: 'READY' },
      { key: 'plan_and_summary', title: 'Plan and timestamped summary', status: 'PENDING' }
    ],
    lastAppointment: { date: 'June 28, 2026', reason: 'VAD post-implant follow-up', clinician: 'Dr. Amara Okafor' },
    changes: [
      { label: 'Updated', text: 'Pump speed and flow readings were synchronized from the device review.', source: 'VAD monitoring · Jul 10' },
      { label: 'New', text: 'Anti-Xa result is below the configured target and requires clinical review.', source: 'Laboratory · Jul 10' },
      { label: 'New', text: 'Patient reported one low-flow alarm without syncope.', source: 'Patient portal · Jul 9' }
    ],
    evidence: ['Signed VAD encounter · Jun 28', 'Device parameter sheet · Jul 10', 'Anti-Xa report · Jul 10'],
    activity: ['Risk review completed · 8 min ago', 'Laboratory result linked · 12 min ago', 'Follow-up opened · Jul 9'],
    action: { action: 'continue', label: 'Complete treatment review' }
  },
  'demo-hemodialysis-session': {
    steps: [
      { key: 'pre_session', title: 'Identity, access, weight and vitals', status: 'COMPLETED' },
      { key: 'configure_session', title: 'Prescription and machine parameters', status: 'COMPLETED' },
      { key: 'monitor_session', title: 'Session monitoring', status: 'READY' },
      { key: 'post_session', title: 'Post-session assessment', status: 'PENDING' },
      { key: 'physician_validation', title: 'Physician validation', status: 'PENDING' }
    ],
    lastAppointment: { date: 'July 8, 2026', reason: 'Chronic hemodialysis session', clinician: 'Renal care team' },
    changes: [
      { label: 'Updated', text: 'Pre-session weight is 1.8 kg above the previous post-session weight.', source: 'Dialysis intake · today' },
      { label: 'New', text: 'Potassium result of 5.4 mmol/L was linked for review.', source: 'Laboratory · today' }
    ],
    evidence: ['Dialysis prescription v12', 'Pre-session observation · today', 'Renal panel · today'],
    activity: ['Machine parameters verified · 4 min ago', 'Identity and access check completed · 11 min ago'],
    action: { action: 'continue', label: 'Complete session monitoring' }
  },
  'demo-pharmacology-referral': {
    steps: [
      { key: 'access_request', title: 'Partner access request', status: 'COMPLETED' },
      { key: 'examination_request', title: 'Examination request', status: 'COMPLETED' },
      { key: 'hospital_approval', title: 'Hospital approval', status: 'COMPLETED' },
      { key: 'receipt_and_digitization', title: 'Receipt and digitization', status: 'READY' },
      { key: 'pharmacologist_validation', title: 'Pharmacologist validation', status: 'PENDING' },
      { key: 'physician_approval', title: 'Physician approval', status: 'PENDING' },
      { key: 'results_release', title: 'Secure results release', status: 'PENDING' }
    ],
    lastAppointment: { date: 'July 9, 2026', reason: 'External examination request submitted', clinician: 'Dr. Claire Fontaine' },
    changes: [
      { label: 'New', text: 'Partner domain and one-time verification code were validated.', source: 'Access gateway · Jul 9' },
      { label: 'New', text: 'Patient consent and examination request were received through the secure link.', source: 'Partner portal · Jul 9' },
      { label: 'Updated', text: 'Shipment status changed to received at the laboratory.', source: 'Specimen tracking · today' }
    ],
    evidence: ['Partner access audit · Jul 9', 'Signed patient consent · Jul 9', 'Specimen receipt · today', 'OCR extraction · pending review'],
    activity: ['Specimen marked received · 6 min ago', 'Hospital approval completed · Jul 9', 'Partner request verified · Jul 9'],
    action: { action: 'continue', label: 'Verify receipt and OCR' }
  }
};

export const demoFlexCareCatalog = {
  organizationId: 'demo-organization-local',
  clinicId: 'demo-clinic-local',
  locations: [{ id: 'demo-location-local', name: 'Medic.pub Demo Clinic' }],
  workflows: demoWorkflowRuns.map((run) => {
    const detail = demoWorkflowDetails[run.id] ?? demoWorkflowDetail;
    const specialtyName = run.specialty.split(' · ')[0] ?? run.specialty;
    const specialtyKey = specialtyName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return {
      moduleKey: specialtyKey,
      moduleVersion: '1.0.0',
      workflowDefinitionId: `${run.id}-definition`,
      workflowDefinitionVersionId: `${run.id}-version`,
      workflowKey: run.id.replace(/^demo-/, ''),
      workflowVersion: '1.0.0',
      title: run.title,
      description: run.nextAction,
      initialStepKey: detail.steps[0]?.key ?? 'start',
      stepCount: detail.steps.length,
      specialty: { id: `${specialtyKey}-specialty`, key: specialtyKey, displayName: specialtyName },
      allowedActions: ['workflow.read'],
      availableLocationIds: ['demo-location-local']
    };
  })
};
