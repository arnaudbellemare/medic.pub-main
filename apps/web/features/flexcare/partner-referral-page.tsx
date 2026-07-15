'use client';

import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { Checkbox } from '@repo/ui/components/checkbox';
import { Input } from '@repo/ui/components/input';
import { Label } from '@repo/ui/components/label';
import { cn } from '@repo/ui/lib/utils';
import { ArrowLeft, ArrowRight, Check, FlaskConical, LockKeyhole, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

const stages = ['Access request', 'Examination request', 'Approval', 'Receipt & OCR', 'Specialist validation', 'Physician approval', 'Results'];

export const PartnerReferralPage = () => {
  const [stage, setStage] = useState(0);
  const [consent, setConsent] = useState(false);
  const canContinue = stage !== 1 || consent;
  return <main className='min-h-screen bg-muted/20'>
    <header className='border-b border-border bg-background'><div className='mx-auto flex min-h-16 max-w-[1320px] items-center justify-between gap-4 px-4'><Link href='/' className='flex items-center gap-2 font-semibold'><span className='grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground'><FlaskConical className='size-5' /></span>Medic.pub Partner Access</Link><div className='flex items-center gap-2'><Badge variant='yellow'>Preview · demo data only</Badge><Badge variant='outline'><LockKeyhole className='size-3' />No password</Badge></div></div></header>
    <div className='border-b border-border bg-background'><ol className='mx-auto flex max-w-[1320px] gap-1 overflow-x-auto px-4 py-3' aria-label='Partner referral progress'>{stages.map((label, index) => <li key={label} className='flex min-w-max items-center'><button type='button' onClick={() => setStage(index)} aria-current={stage === index ? 'step' : undefined} className={cn('flex min-h-9 items-center gap-2 rounded-md px-3 text-xs font-medium text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', index < stage && 'text-green-700', index === stage && 'bg-primary/10 text-primary')}><span className={cn('grid size-5 place-items-center rounded-full border text-[10px]', index < stage && 'border-green-600 bg-green-600 text-white', index === stage && 'border-primary')}>{index < stage ? <Check className='size-3' /> : index + 1}</span>{label}</button>{index < stages.length - 1 ? <ArrowRight className='size-3 text-border' /> : null}</li>)}</ol></div>
    <div className='mx-auto grid max-w-[1100px] gap-5 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_280px]'>
      <section className='rounded-xl border border-border bg-card p-5 md:p-7'><div className='flex items-start justify-between gap-4'><div><div className='text-xs font-semibold uppercase tracking-wide text-primary'>Step {stage + 1} of 7</div><h1 className='mt-2 text-2xl font-semibold'>{stages[stage]}</h1></div><Badge variant='secondary'>{stage < 3 ? 'Partner side' : 'Hospital side'}</Badge></div><StageContent stage={stage} consent={consent} setConsent={setConsent} />
        <div className='mt-7 flex justify-between border-t border-border pt-5'><Button variant='outline' disabled={stage === 0} onClick={() => setStage((current) => current - 1)}><ArrowLeft />Previous</Button><Button disabled={!canContinue || stage === stages.length - 1} onClick={() => setStage((current) => current + 1)}>Continue<ArrowRight /></Button></div>
      </section>
      <aside className='space-y-4'><section className='rounded-xl border border-border bg-card p-4'><div className='flex items-center gap-2 font-semibold'><ShieldCheck className='size-4 text-primary' />Secure handoff</div><ul className='mt-4 space-y-3 text-sm text-muted-foreground'><li>Approved professional domains only</li><li>One-time code and expiring secure link</li><li>Patient consent before submission</li><li>Every handoff recorded and reviewable</li><li>Results released only after physician approval</li></ul></section><Button asChild variant='outline' className='w-full'><Link href='/flexcare'>Open FlexCare catalog</Link></Button></aside>
    </div>
  </main>;
};

const StageContent = ({ stage, consent, setConsent }: { stage: number; consent: boolean; setConsent: (value: boolean) => void }) => {
  if (stage === 0) return <div className='mt-6 grid gap-4 md:grid-cols-2'><Field label='Professional email'><Input defaultValue='c.fontaine@chu-lyon.fr' /></Field><Field label='Full name'><Input defaultValue='Dr Claire Fontaine' /></Field><Field label='Institution'><Input defaultValue='CHU Lyon, France' /></Field><Field label='Requested examination'><Input defaultValue='Asparaginase pharmacokinetics' /></Field><div className='md:col-span-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-900'>Partner domain is eligible for verification. In production, a one-time code is sent and the attempt is audited.</div></div>;
  if (stage === 1) return <div className='mt-6 space-y-4'><div className='grid gap-4 md:grid-cols-2'><Field label='Patient reference'><Input defaultValue='External reference · AD-2048' /></Field><Field label='Specimen collection date'><Input defaultValue='2026-07-10' /></Field><Field label='Clinical question'><Input defaultValue='Dose adjustment and exposure review' /></Field><Field label='Documents'><Input defaultValue='Request form · Consent · Medication list' /></Field></div><label className={cn('flex items-start gap-3 rounded-lg border p-4', consent ? 'border-green-300 bg-green-50' : 'border-border')}><Checkbox checked={consent} onCheckedChange={(value) => setConsent(value === true)} /><span><span className='block text-sm font-medium'>Patient consent confirmed</span><span className='mt-1 block text-xs text-muted-foreground'>Required before the request can enter the hospital workflow.</span></span></label></div>;
  const descriptions = [
    '', '',
    'The hospital administrator validates the request and issues an expiring secure submission link.',
    'The laboratory records specimen receipt, scans the package, and requires a technician to verify OCR-extracted fields.',
    'The pharmacology specialist reviews measurements, trends, source documents, and the draft interpretation.',
    'An authorized physician reviews the evidence and approves the result for release.',
    'The approved report is released through the secure partner link and the delivery event is audited.'
  ];
  return <div className='mt-6 rounded-lg border border-border bg-muted/20 p-5'><h2 className='font-semibold'>{stages[stage]}</h2><p className='mt-2 text-sm leading-6 text-muted-foreground'>{descriptions[stage]}</p><div className='mt-4 rounded-md border border-border bg-background p-3 text-sm'><span className='font-medium'>Workflow owner:</span> {stage === 2 ? 'Hospital administrator' : stage === 3 ? 'Laboratory technician' : stage === 4 ? 'Clinical pharmacologist' : stage === 5 ? 'Approving physician' : 'Partner access service'}</div></div>;
};

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => <div className='space-y-2'><Label>{label}</Label>{children}</div>;
