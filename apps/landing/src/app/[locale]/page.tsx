import { CoordinateGrid } from '@/components/coordinate-grid';
import { GapHub } from '@/components/gap-hub';
import { ProductLinesTabs } from '@/components/product-lines-tabs';
import { Button } from '@repo/ui/components/button';
import { Logo } from '@repo/ui/components/logo';
import {
  Activity,
  ArrowRight,
  BadgeDollarSign,
  CheckCircle2,
  ClipboardCheck,
  FileSearch,
  ReceiptText,
  ShieldCheck,
  Stethoscope,
  UsersRound,
  Warehouse
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

const coordinatedWork = [
  {
    title: 'Admissions',
    detail: 'Identity, visit number, waiting room, kiosk, bed pressure',
    icon: ClipboardCheck
  },
  {
    title: 'Clinical inbox',
    detail: 'Documents, consult prep, specialty forms, staff routing',
    icon: Stethoscope
  },
  {
    title: 'Billing',
    detail: 'Patient bills, invoices, tariffs, payment status',
    icon: ReceiptText
  },
  {
    title: 'TPA + insurance',
    detail: 'Eligibility, pre-auth, claim package, reimbursement',
    icon: ShieldCheck
  },
  {
    title: 'ERP sync',
    detail: 'Odoo handoff, retry queue, failure reason, reconciliation',
    icon: BadgeDollarSign
  },
  {
    title: 'Operations',
    detail: 'Stock, purchasing, biomedical, nutrition, sterilization',
    icon: Warehouse
  },
  {
    title: 'Patient portal',
    detail: 'Messages, wearable signals, access log, shared documents',
    icon: UsersRound
  },
  {
    title: 'Governance',
    detail: 'Quality, incidents, protocols, audit trail, permissions',
    icon: FileSearch
  }
] as const;

const proofPoints = [
  ['Role matrix', 'Medecin, infirmier, gestionnaire, admin, salle attente, borne'],
  ['Mobile + desktop', 'Bottom-tab style mobile access and dense staff views'],
  ['Canada experience', 'Clinical workspace patterns ready for Canadian rollout'],
  ['Algeria mapping', 'Odoo-first HIS/ERP path, TPA workflow, facility setup']
] as const;

const demoPath = ['Admissions intake', 'Clinical record', 'Coverage + claims', 'Patient portal'] as const;

const gapSignals = [
  ['Admissions', 'No single owner', '12 open'],
  ['Clinical', 'Record waiting', '4 escalations'],
  ['Finance', 'Coverage risk', '7 claims']
] as const;

const gapOutcomes = ['Task owner', 'Shared record', 'Visible risk'] as const;

const HERO_BLUR_DATA_URL =
  'data:image/webp;base64,UklGRmQAAABXRUJQVlA4IFgAAACwAwCdASoSAAoAPyV8tFIuJ6UisAgBwCSJZQC/OBLr3c9XAmlkAAD+58U+dEpKKPpb/PPAIchJoMG+XJsO4s2SEmYeGdHBs5QO2Ah5uD+Fo9vmlMeWAAAA';
// The hero is a portrait crop of a landscape image (object-fit: cover), which
// zooms it ~3-4x on phones. Declaring the true rendered width here makes Next
// serve a large source variant instead of upscaling a viewport-width one.
const HERO_IMAGE_SIZES = '(max-width: 640px) 300vw, 100vw';
const HUMAN_IMAGE_SIZES =
  '(max-width: 640px) calc(50vw - 32px), (max-width: 980px) calc(50vw - 44px), calc(25vw - 42px)';
const ADVISOR_IMAGE_SIZES = '(max-width: 640px) 86px, (max-width: 980px) 96px, 112px';
const COMMITMENT_IMAGE_SIZES = '(max-width: 980px) calc(100vw - 62px), 28vw';

const advisors = [
  {
    name: 'Dr. Adrian Vale, MD, MBA',
    role: 'Former hospital network CEO, acute-care operations and governance advisor',
    image: '/marketing/advisor-adrian-vale.jpg'
  },
  {
    name: 'Omar Haddad, MPH',
    role: 'Revenue-cycle operator, insurance claims and ERP transformation lead',
    image: '/marketing/advisor-omar-haddad.jpg'
  },
  {
    name: 'Mei Laurent, RN, DNP',
    role: 'Nursing systems leader for patient access, staffing, and clinical handoffs',
    image: '/marketing/advisor-mei-laurent.jpg'
  },
  {
    name: 'Dr. Nadia Brooks, MD',
    role: 'Emergency medicine advisor for triage, throughput, and care escalation',
    image: '/marketing/advisor-nadia-brooks.jpg'
  },
  {
    name: 'Claire Rousseau, PharmD',
    role: 'Medication safety, pharmacy operations, and stock-control specialist',
    image: '/marketing/advisor-claire-rousseau.jpg'
  },
  {
    name: 'Marc Delacroix, MSc',
    role: 'Hospital data architect for interoperability, audit trails, and reporting',
    image: '/marketing/advisor-marc-delacroix.jpg'
  }
] as const;

export default function Home() {
  return (
    <main className='kaigo-front'>
      <section className='kaigo-front-hero' aria-label='Medic.pub homepage'>
        <div className='kaigo-front-hero-card'>
          <Image
            className='kaigo-front-hero-image'
            src='/marketing/hero-care-ops-poster.jpg'
            alt=''
            fill
            priority
            fetchPriority='high'
            placeholder='blur'
            blurDataURL={HERO_BLUR_DATA_URL}
            quality={95}
            sizes={HERO_IMAGE_SIZES}
            aria-hidden='true'
          />
          <div className='kaigo-front-hero-shade' aria-hidden='true' />

          <div className='kaigo-front-hero-top'>
            <Link href='/' className='kaigo-front-brand' aria-label='Medic.pub home'>
              <Logo size={58} />
              <span>Medic.pub</span>
            </Link>

            <div className='kaigo-front-hero-links'>
              <Link href='/login'>Login</Link>
              <Link href='/register'>Create account</Link>
            </div>
          </div>

          <div className='kaigo-front-hero-copy'>
            <h1>
              The operating layer for
              <span>hospital</span>
              <span>management</span>
            </h1>

            <div className='kaigo-front-announcement'>
              <CheckCircle2 aria-hidden='true' />
              <span>New: multi-role hospital operations layer for clinical, finance, and patient access.</span>
            </div>

            <p>
              Medic.pub helps teams coordinate the high-stakes admissions, clinical handoffs, billing, insurance, ERP
              sync, and patient access that hospitals depend on.
            </p>

            <div className='kaigo-front-hero-actions'>
              <Button asChild size='lg' className='kaigo-front-button kaigo-front-button--ice'>
                <Link href='/login'>Continue to login</Link>
              </Button>
              <Button asChild size='lg' variant='outline' className='kaigo-front-button kaigo-front-button--glass'>
                <Link href='/login'>
                  Open demo
                  <ArrowRight aria-hidden='true' className='size-4' />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className='kaigo-front-products' aria-label='Product lines'>
        <div className='kaigo-front-section-heading'>
          <p>Product lines</p>
          <h2>Pick the environment your team works in</h2>
        </div>

        <ProductLinesTabs />
      </section>

      <section className='kaigo-front-coordinates' aria-label='What Medic.pub coordinates'>
        <div className='kaigo-front-section-heading'>
          <p>What Medic.pub coordinates</p>
          <h2>One operating map for clinical, financial, and patient work.</h2>
        </div>

        <CoordinateGrid>
          {coordinatedWork.map((item) => (
            <article key={item.title}>
              <item.icon aria-hidden='true' />
              <span>{item.title}</span>
              <p>{item.detail}</p>
            </article>
          ))}
        </CoordinateGrid>
      </section>

      <section className='kaigo-front-human' aria-label='Human care layer'>
        <div className='kaigo-front-section-heading'>
          <p>Human care layer</p>
          <h2>Built around the people actually moving care forward</h2>
        </div>

        <div className='kaigo-front-human-grid'>
          <figure className='kaigo-front-human-photo'>
            <Image
              src='/marketing/patient-portal-care.jpg'
              alt='A care coordinator reviewing information on a tablet with a patient and family member'
              fill
              sizes={HUMAN_IMAGE_SIZES}
            />
          </figure>

          <div className='kaigo-front-human-note kaigo-front-human-note--lavender'>
            <span>Patient access</span>
            <strong>Records, bills, messages, and wearable signals shown with clear permission boundaries.</strong>
          </div>

          <figure className='kaigo-front-human-photo'>
            <Image
              src='/marketing/staff-operations-care.jpg'
              alt='A hospital operations manager and clinician reviewing handoff information together'
              fill
              sizes={HUMAN_IMAGE_SIZES}
            />
          </figure>

          <div className='kaigo-front-human-note kaigo-front-human-note--mint'>
            <span>Staff coordination</span>
            <strong>Admissions, clinical work, finance, and operations kept in one shared context.</strong>
          </div>
        </div>
      </section>

      <section className='kaigo-front-gap' aria-label='Hospital operations gap'>
        <div className='kaigo-front-gap-lede'>
          <p className='kaigo-front-kicker'>The gap</p>
          <h2>Hospital teams lose whole days to fragmented handoffs</h2>
          <p>
            Every delay usually starts as a small missing context: who owns it, what record matters, and what risk is
            waiting.
          </p>
        </div>
        <div className='kaigo-front-gap-right'>
          <GapHub />
          <div className='kaigo-front-gap-copy'>
          <div className='kaigo-front-gap-panel-top'>
            <span>Live handoff map</span>
            <strong>Now</strong>
          </div>
          <h3>Handoffs are where hospital operations break down</h3>
          <p>
            Medic.pub shows the next task, owner, and risk across admissions, care, billing, insurance, and operations.
          </p>
          <div className='kaigo-front-gap-signals' aria-label='Fragmented handoff examples'>
            {gapSignals.map(([area, status, count]) => (
              <div key={area} className='kaigo-front-gap-signal'>
                <span className='kaigo-front-gap-signal-dot' aria-hidden='true' />
                <span className='kaigo-front-gap-signal-body'>
                  <span className='kaigo-front-gap-signal-area'>{area}</span>
                  <strong>{status}</strong>
                </span>
                <em>{count}</em>
              </div>
            ))}
          </div>
          <div className='kaigo-front-gap-outcomes' aria-label='Medic.pub handoff outcomes'>
            {gapOutcomes.map((outcome) => (
              <span key={outcome}>
                <CheckCircle2 aria-hidden='true' />
                {outcome}
              </span>
            ))}
          </div>
          </div>
        </div>
      </section>

      <section className='kaigo-front-commitment' aria-label='Medic.pub commitment'>
        <div className='kaigo-front-commitment-title'>
          <div className='kaigo-front-commitment-brandmark'>
            <Logo size={36} aria-hidden='true' />
            <span>Medic.pub</span>
          </div>
          <h2>Built for safer clinical moments and cleaner hospital operations</h2>
        </div>

        <article className='kaigo-front-commitment-card kaigo-front-commitment-card--patients'>
          <Image
            className='kaigo-front-commitment-card-image'
            src='/marketing/commitment-patients.jpg'
            alt=''
            fill
            sizes={COMMITMENT_IMAGE_SIZES}
            quality={85}
            aria-hidden='true'
          />
          <p>To patients</p>
          <h3>Transparent access without exposing what they should not see.</h3>
        </article>

        <article className='kaigo-front-commitment-card kaigo-front-commitment-card--providers'>
          <Image
            className='kaigo-front-commitment-card-image'
            src='/marketing/commitment-providers.jpg'
            alt=''
            fill
            sizes={COMMITMENT_IMAGE_SIZES}
            quality={85}
            aria-hidden='true'
          />
          <p>To healthcare providers</p>
          <h3>Fewer systems to check before acting, reviewing, billing, or proving what happened.</h3>
        </article>
      </section>

      <section className='kaigo-front-advisors' aria-labelledby='kaigo-front-advisors-title'>
        <div className='kaigo-front-section-heading'>
          <p>Advisors</p>
          <h2 id='kaigo-front-advisors-title'>Guided by healthcare operators</h2>
        </div>

        <div className='kaigo-front-advisor-grid'>
          {advisors.map((advisor) => (
            <article key={advisor.name} className='kaigo-front-advisor-card'>
              <div className='kaigo-front-advisor-image'>
                <Image
                  src={advisor.image}
                  alt={`${advisor.name} portrait`}
                  fill
                  sizes={ADVISOR_IMAGE_SIZES}
                />
              </div>
              <div>
                <h3>{advisor.name}</h3>
                <p>{advisor.role}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className='kaigo-front-proof' aria-label='Implementation proof'>
        <div className='kaigo-front-section-heading'>
          <p>Implementation proof</p>
          <h2>Designed for real rollout constraints</h2>
        </div>

        <div className='kaigo-front-proof-grid'>
          {proofPoints.map(([title, detail]) => (
            <article key={title}>
              <Activity aria-hidden='true' />
              <h3>{title}</h3>
              <p>{detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className='kaigo-front-final'>
        <div className='kaigo-front-final-copy'>
          <p className='kaigo-front-kicker'>Ready to see the workspace?</p>
          <h2>Walk through admissions, clinical records, billing, claims, and patient portal access.</h2>
          <Button asChild size='lg' className='kaigo-front-button kaigo-front-button--dark'>
            <Link href='/login'>
              Open demo
              <ArrowRight aria-hidden='true' className='size-4' />
            </Link>
          </Button>
        </div>

        <div className='kaigo-front-final-path' aria-label='Demo workspace path'>
          {demoPath.map((item, index) => (
            <div key={item} className='kaigo-front-final-step'>
              <span>{String(index + 1).padStart(2, '0')}</span>
              <p>{item}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className='kaigo-front-footer'>
        <Link href='/' className='kaigo-front-brand' aria-label='Medic.pub home'>
          <Logo size={40} />
          <span>Medic.pub</span>
        </Link>

        <nav aria-label='Footer'>
          <Link href='/login'>Login</Link>
          <Link href='/register'>Create account</Link>
          <Link href='/login'>Open demo</Link>
        </nav>

        <small>Copyright © {new Date().getFullYear()} Medic.pub. All rights reserved.</small>
      </footer>
    </main>
  );
}
