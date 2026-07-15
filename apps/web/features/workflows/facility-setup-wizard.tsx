'use client';

import { isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { Checkbox } from '@repo/ui/components/checkbox';
import { Input } from '@repo/ui/components/input';
import { Label } from '@repo/ui/components/label';
import { cn } from '@repo/ui/lib/utils';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Building2, Check, CheckCircle2, Clock3, MapPin, PackageCheck, ShieldCheck, Stethoscope } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

const demoCatalog = [
  { key: 'cardiology', version: '1.0.0', displayName: 'Cardiology', description: 'Diagnostic review, VAD follow-up, and patient instructions.', workflowCount: 2, appointmentTypes: ['Assessment', 'Follow-up'], metrics: [] },
  { key: 'chiropractic', version: '1.0.0', displayName: 'Chiropractic', description: 'Intake, treatment sessions, care plans, and reassessment.', workflowCount: 1, appointmentTypes: ['Intake', 'Treatment', 'Reassessment'], metrics: [] },
  { key: 'osteopathy', version: '1.0.0', displayName: 'Osteopathy', description: 'Structural assessment, sessions, and outcome follow-up.', workflowCount: 1, appointmentTypes: ['Assessment', 'Session', 'Follow-up'], metrics: [] },
  { key: 'nephrology', version: '1.0.0', displayName: 'Nephrology & dialysis', description: 'Guided hemodialysis sessions and physician validation.', workflowCount: 1, appointmentTypes: ['Dialysis session', 'Follow-up'], metrics: [] },
  { key: 'precision-pharmacology', version: '1.0.0', displayName: 'Precision pharmacology referrals', description: 'Partner access, specimen receipt, specialist review, and secure result release.', workflowCount: 1, appointmentTypes: ['External request', 'Review'], metrics: [] }
];
const steps = ['Clinic', 'Specialties', 'Operations', 'Readiness', 'Review'];

export const FacilitySetupWizard = () => {
  const isDemo = isDemoSessionActive();
  const demoQuery = useQuery({ queryKey: ['demo', 'specialty-pack-catalog'], queryFn: async () => demoCatalog, enabled: isDemo });
  const apiQuery = useQuery(orpc.clinicProvisioning.getCatalog.queryOptions({ enabled: !isDemo }));
  const catalogQuery = isDemo ? demoQuery : apiQuery;
  const provision = useMutation(orpc.clinicProvisioning.provision.mutationOptions());
  const [step, setStep] = useState(0);
  const [complete, setComplete] = useState(false);
  const [name, setName] = useState('Medic.pub Specialty Clinic');
  const [slug, setSlug] = useState('medicpub-specialty-clinic');
  const [timezone, setTimezone] = useState('America/Toronto');
  const [locationName, setLocationName] = useState('Main clinic');
  const [address, setAddress] = useState('');
  const [packKeys, setPackKeys] = useState<string[]>(['cardiology']);
  const [hours, setHours] = useState('Mon–Fri · 08:00–17:00');
  const [saveBlueprint, setSaveBlueprint] = useState(true);
  const [readiness, setReadiness] = useState({ privacyReviewed: false, staffReady: false, recoveryReady: false });
  const catalog = catalogQuery.data ?? [];
  const ready = Object.values(readiness).every(Boolean);
  const canContinue = [Boolean(name && slug && locationName), packKeys.length > 0, Boolean(hours), ready, true][step];
  const selectedPacks = useMemo(() => catalog.filter(pack => packKeys.includes(pack.key)), [catalog, packKeys]);

  const activate = async () => {
    if (isDemo) { setComplete(true); return; }
    await provision.mutateAsync({ name, slug, timezone,
      locations: [{ name: locationName, slug: slug + '-main', address: address || undefined }],
      packKeys, operatingHours: { display: hours }, saveBlueprint,
      readiness: { privacyReviewed: true, staffReady: true, recoveryReady: true } });
    setComplete(true);
  };

  if (complete) return <main className='mx-auto max-w-3xl py-12'><div className='rounded-xl border border-green-200 bg-green-50 p-8 text-center'>
    <span className='mx-auto grid size-12 place-items-center rounded-full bg-green-600 text-white'><CheckCircle2 /></span>
    <h1 className='mt-4 text-2xl font-semibold'>Clinic ready for activation</h1>
    <p className='mx-auto mt-2 max-w-xl text-sm text-green-900/70'>{name} was configured with {selectedPacks.map(pack => pack.displayName).join(', ')}. No patient data was copied.</p>
    <div className='mt-6 flex justify-center gap-2'><Button asChild><Link href='/workflows'>Open workflow workspace</Link></Button><Button asChild variant='outline'><Link href='/dashboard'>Platform overview</Link></Button></div>
  </div></main>;

  return <main className='mx-auto w-full max-w-[1180px] space-y-5 pb-12'>
    <header className='border-b border-border pb-5'><Button asChild variant='ghost' size='sm' className='-ml-3 mb-2'><Link href='/dashboard'><ArrowLeft />Back to platform</Link></Button>
      <div className='flex items-center gap-3'><span className='grid size-10 place-items-center rounded-lg border border-primary/20 bg-primary/10 text-primary'><Building2 /></span><div><h1 className='text-3xl font-semibold tracking-tight'>Open a clinic</h1><p className='mt-1 text-sm text-muted-foreground'>Configure the location, specialty workflows, team readiness, and activation controls.</p></div></div>
    </header>

    <ol className='grid grid-cols-5 gap-1' aria-label='Clinic setup progress'>{steps.map((label, index) => <li key={label} className='min-w-0'><button type='button' onClick={() => index <= step && setStep(index)} className='w-full text-left' aria-current={index === step ? 'step' : undefined}><div className={cn('h-1 rounded-full bg-muted', index <= step && 'bg-primary')} /><div className={cn('mt-2 truncate text-xs text-muted-foreground', index === step && 'font-semibold text-foreground')}>{index + 1}. {label}</div></button></li>)}</ol>

    <section className='grid overflow-hidden rounded-xl border border-border bg-card lg:grid-cols-[230px_minmax(0,1fr)]'>
      <aside className='border-b border-border bg-muted/20 p-5 lg:border-b-0 lg:border-r'><div className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>Activation dossier</div><div className='mt-5 space-y-4'><Dossier icon={Building2} label='Clinic' value={name || 'Not named'} /><Dossier icon={MapPin} label='Location' value={locationName || 'Not configured'} /><Dossier icon={Stethoscope} label='Specialties' value={`${packKeys.length} selected`} /><Dossier icon={ShieldCheck} label='Readiness' value={ready ? 'Ready' : 'Checks pending'} /></div><p className='mt-6 border-t border-border pt-4 text-xs leading-5 text-muted-foreground'>Blueprints copy configuration only—never patients, documents, encounters, evidence, credentials, or secrets.</p></aside>
      <div className='min-h-[500px] p-5 md:p-7'>
        {step === 0 && <Section title='Clinic identity and location' description='Create the operating boundary clinicians will select when they work.'><div className='grid gap-4 md:grid-cols-2'><Field label='Clinic name'><Input value={name} onChange={e => setName(e.target.value)} /></Field><Field label='Clinic slug'><Input value={slug} onChange={e => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} /></Field><Field label='Primary location'><Input value={locationName} onChange={e => setLocationName(e.target.value)} /></Field><Field label='Timezone'><Input value={timezone} onChange={e => setTimezone(e.target.value)} /></Field><Field label='Address' wide><Input value={address} onChange={e => setAddress(e.target.value)} placeholder='Optional during pilot setup' /></Field></div></Section>}
        {step === 1 && <Section title='Install specialty packs' description='Each pack adds versioned workflows, appointment types, permissions, and clinic metrics.'>{catalogQuery.isLoading ? <p className='text-sm text-muted-foreground'>Loading specialty catalog…</p> : <div className='grid gap-3 md:grid-cols-3'>{catalog.map(pack => { const selected = packKeys.includes(pack.key); return <button key={pack.key} type='button' aria-pressed={selected} onClick={() => setPackKeys(current => selected ? current.filter(key => key !== pack.key) : [...current, pack.key])} className={cn('min-h-48 rounded-xl border p-4 text-left transition-colors hover:border-primary/40', selected ? 'border-primary bg-primary/5' : 'border-border')}><div className='flex items-center justify-between'><span className='grid size-9 place-items-center rounded-lg bg-muted text-primary'><Stethoscope /></span>{selected ? <Badge><Check />Selected</Badge> : <Badge variant='outline'>v{pack.version}</Badge>}</div><h3 className='mt-4 font-semibold'>{pack.displayName}</h3><p className='mt-2 text-sm text-muted-foreground'>{pack.description}</p><div className='mt-4 text-xs text-muted-foreground'>{pack.workflowCount} workflow · {pack.appointmentTypes.length} appointment types</div></button>; })}</div>}</Section>}
        {step === 2 && <Section title='Operating configuration' description='Set the first location schedule and preserve it in a reusable blueprint.'><div className='space-y-5'><Field label='Operating hours'><Input value={hours} onChange={e => setHours(e.target.value)} /></Field><label className='flex items-start gap-3 rounded-lg border border-border p-4'><Checkbox checked={saveBlueprint} onCheckedChange={value => setSaveBlueprint(value === true)} /><span><span className='block text-sm font-medium'>Save as a clinic blueprint</span><span className='mt-1 block text-xs text-muted-foreground'>Reuse specialty, location, and operating configuration when opening another clinic.</span></span></label></div></Section>}
        {step === 3 && <Section title='Activation readiness' description='These controls are mandatory before a clinic becomes active.'><div className='space-y-3'><Readiness checked={readiness.privacyReviewed} onChange={value => setReadiness(current => ({ ...current, privacyReviewed: value }))} title='Privacy and access boundaries reviewed' detail='Tenant, consent, retention, and clinic access responsibilities are assigned.' /><Readiness checked={readiness.staffReady} onChange={value => setReadiness(current => ({ ...current, staffReady: value }))} title='Clinic administrator and staff ownership confirmed' detail='At least one administrator owns onboarding, access reviews, and support escalation.' /><Readiness checked={readiness.recoveryReady} onChange={value => setReadiness(current => ({ ...current, recoveryReady: value }))} title='Recovery and downtime process confirmed' detail='The clinic knows how to continue and escalate if the platform is unavailable.' /></div></Section>}
        {step === 4 && <Section title='Review and activate' description='Only configuration will be created. Existing patient records remain untouched.'><div className='divide-y divide-border rounded-lg border border-border'><Review label='Clinic' value={name} /><Review label='Location' value={`${locationName} · ${timezone}`} /><Review label='Specialties' value={selectedPacks.map(pack => pack.displayName).join(', ')} /><Review label='Operating hours' value={hours} /><Review label='Blueprint' value={saveBlueprint ? 'Save reusable configuration' : 'Do not save'} /><Review label='Readiness' value='Privacy, staff, and recovery confirmed' /></div>{provision.isError ? <p role='alert' className='mt-4 text-sm text-red-700'>{provision.error.message}</p> : null}</Section>}
      </div>
    </section>
    <footer className='flex items-center justify-between'><Button variant='outline' disabled={step === 0} onClick={() => setStep(current => current - 1)}><ArrowLeft />Back</Button>{step < steps.length - 1 ? <Button disabled={!canContinue} onClick={() => setStep(current => current + 1)}>Continue<ArrowRight /></Button> : <Button disabled={!ready || provision.isPending} onClick={activate}>{provision.isPending ? 'Activating…' : 'Activate clinic'}<PackageCheck /></Button>}</footer>
  </main>;
};

const Section = ({ title, description, children }: { title: string; description: string; children: React.ReactNode }) => <div><h2 className='text-xl font-semibold'>{title}</h2><p className='mt-1 text-sm text-muted-foreground'>{description}</p><div className='mt-6'>{children}</div></div>;
const Field = ({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) => <div className={cn('space-y-2', wide && 'md:col-span-2')}><Label>{label}</Label>{children}</div>;
const Dossier = ({ icon: Icon, label, value }: { icon: typeof Building2; label: string; value: string }) => <div className='flex gap-3'><Icon className='mt-0.5 size-4 shrink-0 text-primary' /><div><div className='text-xs text-muted-foreground'>{label}</div><div className='mt-0.5 text-sm font-medium'>{value}</div></div></div>;
const Readiness = ({ checked, onChange, title, detail }: { checked: boolean; onChange: (value: boolean) => void; title: string; detail: string }) => <label className={cn('flex items-start gap-3 rounded-lg border p-4', checked ? 'border-green-300 bg-green-50' : 'border-border')}><Checkbox checked={checked} onCheckedChange={value => onChange(value === true)} /><span><span className='block text-sm font-medium'>{title}</span><span className='mt-1 block text-xs text-muted-foreground'>{detail}</span></span></label>;
const Review = ({ label, value }: { label: string; value: string }) => <div className='flex items-start justify-between gap-5 px-4 py-3 text-sm'><span className='text-muted-foreground'>{label}</span><span className='text-right font-medium'>{value}</span></div>;
