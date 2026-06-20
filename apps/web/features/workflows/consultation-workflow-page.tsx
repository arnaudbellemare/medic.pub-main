'use client';

import { useAppointments } from '../appointment/use-appointments';
import { useClinicalSessions } from '../clinical-session/use-clinical-sessions';
import { useCreateClinicalSession } from '../clinical-session/use-create-clinical-session';
import { useDoctors } from '../doctor/use-doctors';
import { MedicPanel, MedicStatusBadge, MedicSurface } from '@/components/medic-design-system';
import { Button } from '@repo/ui/components/button';
import { Input } from '@repo/ui/components/input';
import { Label } from '@repo/ui/components/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/components/select';
import { Textarea } from '@repo/ui/components/textarea';
import { H2 } from '@repo/ui/components/typography';
import { CheckCircle2, Circle, ClipboardList, FileText, Pill, Stethoscope } from 'lucide-react';
import { useState } from 'react';

type SessionStep = 'setup' | 'reason' | 'vitals' | 'assessment' | 'treatment' | 'prescription' | 'followUp';

const sessionSteps: { key: SessionStep; label: string }[] = [
  { key: 'setup', label: 'Session setup' },
  { key: 'reason', label: 'Reason and context' },
  { key: 'vitals', label: 'Vitals' },
  { key: 'assessment', label: 'Assessment' },
  { key: 'treatment', label: 'Treatment plan' },
  { key: 'prescription', label: 'Prescription notes' },
  { key: 'followUp', label: 'Follow-up' }
];

export const ConsultationWorkflowPage = () => {
  const doctorsQuery = useDoctors();
  const appointmentsQuery = useAppointments();
  const sessionsQuery = useClinicalSessions();
  const createSession = useCreateClinicalSession();

  const [title, setTitle] = useState('Consultation');
  const [doctorId, setDoctorId] = useState<string | undefined>();
  const [appointmentId, setAppointmentId] = useState<string | undefined>();
  const [reasonForVisit, setReasonForVisit] = useState('');
  const [vitals, setVitals] = useState({ bloodPressure: '', pulse: '', temperature: '', weight: '' });
  const [assessment, setAssessment] = useState('');
  const [treatmentPlan, setTreatmentPlan] = useState('');
  const [prescriptionNotes, setPrescriptionNotes] = useState('');
  const [followUpInstructions, setFollowUpInstructions] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [activeStep, setActiveStep] = useState<SessionStep>('setup');

  const stepComplete: Record<SessionStep, boolean> = {
    setup: Boolean(title.trim()),
    reason: Boolean(reasonForVisit.trim()),
    vitals: Object.values(vitals).some(Boolean),
    assessment: Boolean(assessment.trim()),
    treatment: Boolean(treatmentPlan.trim()),
    prescription: Boolean(prescriptionNotes.trim()),
    followUp: Boolean(followUpInstructions.trim() || followUpDate)
  };
  const completedSteps = sessionSteps.filter((step) => stepComplete[step.key]).length;
  const activeStepIndex = sessionSteps.findIndex((step) => step.key === activeStep);
  const isFirstStep = activeStepIndex === 0;
  const isLastStep = activeStepIndex === sessionSteps.length - 1;

  const saveSession = async (status: 'DRAFT' | 'NEEDS_REVIEW' | 'SIGNED') => {
    await createSession.mutateAsync({
      title,
      doctorId,
      appointmentId,
      specialty: 'GENERAL',
      status,
      reasonForVisit,
      vitals,
      structuredInputs: {
        stepsCompleted: completedSteps,
        requiredSteps: sessionSteps.length
      },
      assessment,
      treatmentPlan,
      prescriptionNotes,
      followUpInstructions,
      followUpDate: followUpDate ? new Date(followUpDate).toISOString() : undefined
    });
  };

  return (
    <div className='space-y-6'>
      <div className='flex flex-col gap-3 md:flex-row md:items-center md:justify-between'>
        <div>
          <H2>Consultation workflow</H2>
          <p className='mt-2 text-sm text-muted-foreground'>
            {completedSteps}/{sessionSteps.length} sections completed
          </p>
        </div>
        <div className='flex flex-wrap gap-2'>
          <Button variant='outline' disabled={createSession.isPending} onClick={() => saveSession('DRAFT')}>
            Save draft
          </Button>
          <Button variant='secondary' disabled={createSession.isPending} onClick={() => saveSession('NEEDS_REVIEW')}>
            Needs review
          </Button>
          <Button
            disabled={createSession.isPending || completedSteps < sessionSteps.length}
            onClick={() => saveSession('SIGNED')}
          >
            Sign session
          </Button>
        </div>
      </div>

      <div className='grid gap-4 lg:grid-cols-[280px_1fr]'>
        <MedicPanel className='p-4'>
          <div className='mb-4 flex items-center gap-2 font-medium'>
            <ClipboardList className='h-4 w-4' />
            Session steps
          </div>
          <div className='space-y-3'>
            {sessionSteps.map((step) => {
              const done = stepComplete[step.key];
              const active = step.key === activeStep;
              return (
                <button
                  key={step.key}
                  type='button'
                  className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors ${
                    active ? 'bg-primary/10 text-foreground' : 'hover:bg-muted/40'
                  }`}
                  aria-current={active ? 'step' : undefined}
                  onClick={() => setActiveStep(step.key)}
                >
                  {done ? (
                    <CheckCircle2 className='h-4 w-4 text-green-600' />
                  ) : (
                    <Circle className='h-4 w-4 text-muted-foreground' />
                  )}
                  <span>{step.label}</span>
                </button>
              );
            })}
          </div>
          <div className='mt-6 border-t pt-4'>
            <div className='text-sm font-medium'>Recent sessions</div>
            <div className='mt-3 space-y-2'>
              {(sessionsQuery.data ?? []).slice(0, 4).map((session) => (
                <MedicSurface key={session.id} className='p-2 text-sm'>
                  <div className='font-medium'>{session.title}</div>
                  <MedicStatusBadge className='mt-1'>{session.status}</MedicStatusBadge>
                </MedicSurface>
              ))}
            </div>
          </div>
        </MedicPanel>

        <div className='space-y-4'>
          {activeStep === 'setup' && (
            <MedicPanel className='p-4'>
              <div className='flex items-center gap-2 text-base font-semibold'>
                  <Stethoscope className='h-4 w-4' />
                  Session setup
              </div>
              <div className='mt-4 grid gap-4 md:grid-cols-2'>
                <div className='space-y-2'>
                  <Label>Title</Label>
                  <Input value={title} onChange={(event) => setTitle(event.target.value)} />
                </div>
                <div className='space-y-2'>
                  <Label>Doctor</Label>
                  <Select onValueChange={setDoctorId} value={doctorId}>
                    <SelectTrigger>
                      <SelectValue placeholder='Select doctor' />
                    </SelectTrigger>
                    <SelectContent>
                      {(doctorsQuery.data ?? []).map((doctor) => (
                        <SelectItem key={doctor.id} value={doctor.id}>
                          {doctor.firstName} {doctor.lastName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className='space-y-2 md:col-span-2'>
                  <Label>Appointment</Label>
                  <Select onValueChange={setAppointmentId} value={appointmentId}>
                    <SelectTrigger>
                      <SelectValue placeholder='Link appointment' />
                    </SelectTrigger>
                    <SelectContent>
                      {(appointmentsQuery.data ?? []).map((appointment) => (
                        <SelectItem key={appointment.id} value={appointment.id}>
                          {appointment.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </MedicPanel>
          )}

          {['reason', 'vitals', 'assessment', 'treatment'].includes(activeStep) && (
            <MedicPanel className='p-4'>
              <div className='flex items-center gap-2 text-base font-semibold'>
                  <FileText className='h-4 w-4' />
                  {activeStep === 'reason'
                    ? 'Reason and context'
                    : activeStep === 'vitals'
                      ? 'Vitals'
                      : activeStep === 'assessment'
                        ? 'Assessment'
                        : 'Treatment plan'}
              </div>
              <div className='mt-4 space-y-4'>
                {activeStep === 'reason' && (
                  <div className='space-y-2'>
                    <Label>Reason for visit</Label>
                    <Textarea value={reasonForVisit} onChange={(event) => setReasonForVisit(event.target.value)} />
                  </div>
                )}
                {activeStep === 'vitals' && (
                  <div className='grid gap-3 md:grid-cols-4'>
                    <div className='space-y-2'>
                      <Label>Blood pressure</Label>
                      <Input
                        value={vitals.bloodPressure}
                        onChange={(event) =>
                          setVitals((current) => ({ ...current, bloodPressure: event.target.value }))
                        }
                      />
                    </div>
                    <div className='space-y-2'>
                      <Label>Pulse</Label>
                      <Input
                        value={vitals.pulse}
                        onChange={(event) => setVitals((current) => ({ ...current, pulse: event.target.value }))}
                      />
                    </div>
                    <div className='space-y-2'>
                      <Label>Temperature</Label>
                      <Input
                        value={vitals.temperature}
                        onChange={(event) => setVitals((current) => ({ ...current, temperature: event.target.value }))}
                      />
                    </div>
                    <div className='space-y-2'>
                      <Label>Weight</Label>
                      <Input
                        value={vitals.weight}
                        onChange={(event) => setVitals((current) => ({ ...current, weight: event.target.value }))}
                      />
                    </div>
                  </div>
                )}
                {activeStep === 'assessment' && (
                  <div className='space-y-2'>
                    <Label>Assessment</Label>
                    <Textarea value={assessment} onChange={(event) => setAssessment(event.target.value)} />
                  </div>
                )}
                {activeStep === 'treatment' && (
                  <div className='space-y-2'>
                    <Label>Treatment plan</Label>
                    <Textarea value={treatmentPlan} onChange={(event) => setTreatmentPlan(event.target.value)} />
                  </div>
                )}
              </div>
            </MedicPanel>
          )}

          {['prescription', 'followUp'].includes(activeStep) && (
            <MedicPanel className='p-4'>
              <div className='flex items-center gap-2 text-base font-semibold'>
                  <Pill className='h-4 w-4' />
                  {activeStep === 'prescription' ? 'Prescription notes' : 'Follow-up'}
              </div>
              <div className='mt-4 space-y-4'>
                {activeStep === 'prescription' && (
                  <div className='space-y-2'>
                    <Label>Prescription notes</Label>
                    <Textarea
                      value={prescriptionNotes}
                      onChange={(event) => setPrescriptionNotes(event.target.value)}
                    />
                  </div>
                )}
                {activeStep === 'followUp' && (
                  <div className='grid gap-4 md:grid-cols-[1fr_220px]'>
                    <div className='space-y-2'>
                      <Label>Follow-up instructions</Label>
                      <Textarea
                        value={followUpInstructions}
                        onChange={(event) => setFollowUpInstructions(event.target.value)}
                      />
                    </div>
                    <div className='space-y-2'>
                      <Label>Follow-up date</Label>
                      <Input
                        type='date'
                        value={followUpDate}
                        onChange={(event) => setFollowUpDate(event.target.value)}
                      />
                    </div>
                  </div>
                )}
              </div>
            </MedicPanel>
          )}

          <div className='flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between'>
            <Button
              type='button'
              variant='outline'
              disabled={isFirstStep}
              onClick={() => setActiveStep(sessionSteps[Math.max(0, activeStepIndex - 1)]?.key ?? 'setup')}
            >
              Back
            </Button>
            <div className='flex items-center gap-2'>
              <MedicStatusBadge variant={stepComplete[activeStep] ? 'green' : 'outline'}>
                {stepComplete[activeStep] ? 'Step complete' : 'Step open'}
              </MedicStatusBadge>
              <Button
                type='button'
                disabled={isLastStep}
                onClick={() =>
                  setActiveStep(sessionSteps[Math.min(sessionSteps.length - 1, activeStepIndex + 1)]?.key ?? 'followUp')
                }
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
