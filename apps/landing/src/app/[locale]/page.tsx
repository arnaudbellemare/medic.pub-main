import { CoordinateGrid } from '@/components/coordinate-grid';
import { GapHub } from '@/components/gap-hub';
import { ProductLinesTabs } from '@/components/product-lines-tabs';
import { getHomeCopy } from '@/content/home-copy';
import { Button } from '@repo/ui/components/button';
import { Logo } from '@repo/ui/components/logo';
import { SmoothScroll } from '@repo/ui/components/smooth-scroll';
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

const coordinateIcons = [ClipboardCheck, Stethoscope, ReceiptText, ShieldCheck, BadgeDollarSign, Warehouse, UsersRound, FileSearch] as const;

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
    image: '/marketing/advisor-adrian-vale.jpg'
  },
  {
    name: 'Omar Haddad, MPH',
    image: '/marketing/advisor-omar-haddad.jpg'
  },
  {
    name: 'Mei Laurent, RN, DNP',
    image: '/marketing/advisor-mei-laurent.jpg'
  },
  {
    name: 'Dr. Nadia Brooks, MD',
    image: '/marketing/advisor-nadia-brooks.jpg'
  },
  {
    name: 'Claire Rousseau, PharmD',
    image: '/marketing/advisor-claire-rousseau.jpg'
  },
  {
    name: 'Marc Delacroix, MSc',
    image: '/marketing/advisor-marc-delacroix.jpg'
  }
] as const;

function LocaleSwitcher({ locale, label, className }: { locale: string; label: string; className: string }) {
  return (
    <nav className={className} aria-label={label}>
      <Link href='/fr' hrefLang='fr' lang='fr' aria-label='Français' aria-current={locale === 'fr' ? 'page' : undefined}>
        FR
      </Link>
      <span aria-hidden='true'>/</span>
      <Link href='/en' hrefLang='en' lang='en' aria-label='English' aria-current={locale === 'en' ? 'page' : undefined}>
        ENG
      </Link>
    </nav>
  );
}

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const copy = getHomeCopy(locale);
  const localizedPath = (path: string) => `/${locale}${path}`;

  return (
    <main className='kaigo-front'>
      <SmoothScroll />
      <section className='kaigo-front-hero' aria-label={copy.accessibility.homepage}>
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
            <Link href={`/${locale}`} className='kaigo-front-brand' aria-label={copy.accessibility.brandHome}>
              <Logo size={58} />
              <span>Medic.pub</span>
            </Link>

            <div className='kaigo-front-hero-links'>
              <Link href={localizedPath('/login')}>{copy.navigation.login}</Link>
              <Link href={localizedPath('/register')}>{copy.navigation.createAccount}</Link>
            </div>
          </div>

          <div className='kaigo-front-hero-copy'>
            <h1>
              {copy.hero.lead}
              <span>{copy.hero.lineOne}</span>
              <span>{copy.hero.lineTwo}</span>
            </h1>

            <div className='kaigo-front-announcement'>
              <CheckCircle2 aria-hidden='true' />
              <span>{copy.hero.announcement}</span>
            </div>

            <p>{copy.hero.description}</p>

            <div className='kaigo-front-hero-actions'>
              <Button asChild size='lg' className='kaigo-front-button kaigo-front-button--ice'>
                <Link href={localizedPath('/login')}>{copy.navigation.continueToLogin}</Link>
              </Button>
              <Button asChild size='lg' variant='outline' className='kaigo-front-button kaigo-front-button--glass'>
                <Link href={localizedPath('/login')}>
                  {copy.navigation.openDemo}
                  <ArrowRight aria-hidden='true' className='size-4' />
                </Link>
              </Button>
            </div>
          </div>

          <LocaleSwitcher
            locale={locale}
            label={copy.accessibility.languageSwitcher}
            className='kaigo-front-locale-switcher kaigo-front-locale-switcher--hero'
          />
        </div>
      </section>

      <section className='kaigo-front-products' aria-label={copy.accessibility.productLines}>
        <div className='kaigo-front-section-heading'>
          <p>{copy.products.kicker}</p>
          <h2>{copy.products.title}</h2>
        </div>

        <ProductLinesTabs productLines={copy.products.lines} ariaLabel={copy.accessibility.productLines} />
      </section>

      <section className='kaigo-front-coordinates' aria-label={copy.accessibility.coordinates}>
        <div className='kaigo-front-section-heading'>
          <p>{copy.coordinates.kicker}</p>
          <h2>{copy.coordinates.title}</h2>
        </div>

        <CoordinateGrid showMore={copy.coordinates.showMore} showLess={copy.coordinates.showLess}>
          {copy.coordinates.items.map((item, index) => {
            const Icon = coordinateIcons[index] ?? ClipboardCheck;
            return (
            <article key={item.title}>
              <Icon aria-hidden='true' />
              <span>{item.title}</span>
              <p>{item.detail}</p>
            </article>
            );
          })}
        </CoordinateGrid>
      </section>

      <section className='kaigo-front-human' aria-label={copy.accessibility.humanCare}>
        <div className='kaigo-front-section-heading'>
          <p>{copy.human.kicker}</p>
          <h2>{copy.human.title}</h2>
        </div>

        <div className='kaigo-front-human-grid'>
          <figure className='kaigo-front-human-photo'>
            <Image
              src='/marketing/patient-portal-care.jpg'
              alt={copy.accessibility.patientPhoto}
              fill
              sizes={HUMAN_IMAGE_SIZES}
            />
          </figure>

          <div className='kaigo-front-human-note kaigo-front-human-note--lavender'>
            <span>{copy.human.patientLabel}</span>
            <strong>{copy.human.patientDetail}</strong>
          </div>

          <figure className='kaigo-front-human-photo'>
            <Image
              src='/marketing/staff-operations-care.jpg'
              alt={copy.accessibility.staffPhoto}
              fill
              sizes={HUMAN_IMAGE_SIZES}
            />
          </figure>

          <div className='kaigo-front-human-note kaigo-front-human-note--mint'>
            <span>{copy.human.staffLabel}</span>
            <strong>{copy.human.staffDetail}</strong>
          </div>
        </div>
      </section>

      <section className='kaigo-front-gap' aria-label={copy.accessibility.gap}>
        <div className='kaigo-front-gap-lede'>
          <p className='kaigo-front-kicker'>{copy.gap.kicker}</p>
          <h2>{copy.gap.title}</h2>
          <p>{copy.gap.introduction}</p>
        </div>
        <div className='kaigo-front-gap-right'>
          <GapHub labels={copy.gap.nodeLabels} />
          <div className='kaigo-front-gap-copy'>
          <div className='kaigo-front-gap-panel-top'>
            <span>{copy.gap.liveMap}</span>
            <strong>{copy.gap.now}</strong>
          </div>
          <h3>{copy.gap.panelTitle}</h3>
          <p>{copy.gap.panelDetail}</p>
          <div className='kaigo-front-gap-signals' aria-label={copy.accessibility.gapSignals}>
            {copy.gap.signals.map(([area, status, count]) => (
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
          <div className='kaigo-front-gap-outcomes' aria-label={copy.accessibility.gapOutcomes}>
            {copy.gap.outcomes.map((outcome) => (
              <span key={outcome}>
                <CheckCircle2 aria-hidden='true' />
                {outcome}
              </span>
            ))}
          </div>
          </div>
        </div>
      </section>

      <section className='kaigo-front-commitment' aria-label={copy.accessibility.commitment}>
        <div className='kaigo-front-commitment-title'>
          <div className='kaigo-front-commitment-brandmark'>
            <Logo size={36} aria-hidden='true' />
            <span>Medic.pub</span>
          </div>
          <h2>{copy.commitment.title}</h2>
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
          <p>{copy.commitment.patientsLabel}</p>
          <h3>{copy.commitment.patientsDetail}</h3>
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
          <p>{copy.commitment.providersLabel}</p>
          <h3>{copy.commitment.providersDetail}</h3>
        </article>
      </section>

      <section className='kaigo-front-advisors' aria-labelledby='kaigo-front-advisors-title'>
        <div className='kaigo-front-section-heading'>
          <p>{copy.advisors.kicker}</p>
          <h2 id='kaigo-front-advisors-title'>{copy.advisors.title}</h2>
        </div>

        <div className='kaigo-front-advisor-grid'>
          {advisors.map((advisor, index) => (
            <article key={advisor.name} className='kaigo-front-advisor-card'>
              <div className='kaigo-front-advisor-image'>
                <Image
                  src={advisor.image}
                  alt={`${advisor.name} — ${copy.accessibility.advisorPortrait}`}
                  fill
                  sizes={ADVISOR_IMAGE_SIZES}
                />
              </div>
              <div>
                <h3>{advisor.name}</h3>
                <p>{copy.advisors.roles[index]}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className='kaigo-front-proof' aria-label={copy.accessibility.proof}>
        <div className='kaigo-front-section-heading'>
          <p>{copy.proof.kicker}</p>
          <h2>{copy.proof.title}</h2>
        </div>

        <div className='kaigo-front-proof-grid'>
          {copy.proof.points.map(([title, detail]) => (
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
          <p className='kaigo-front-kicker'>{copy.final.kicker}</p>
          <h2>{copy.final.title}</h2>
          <Button asChild size='lg' className='kaigo-front-button kaigo-front-button--dark'>
            <Link href={localizedPath('/login')}>
              {copy.navigation.openDemo}
              <ArrowRight aria-hidden='true' className='size-4' />
            </Link>
          </Button>
        </div>

        <div className='kaigo-front-final-path' aria-label={copy.accessibility.demoPath}>
          {copy.final.path.map((item, index) => (
            <div key={item} className='kaigo-front-final-step'>
              <span>{String(index + 1).padStart(2, '0')}</span>
              <p>{item}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className='kaigo-front-footer'>
        <Link href={`/${locale}`} className='kaigo-front-brand' aria-label={copy.accessibility.brandHome}>
          <Logo size={40} />
          <span>Medic.pub</span>
        </Link>

        <nav aria-label={copy.accessibility.footer}>
          <Link href={localizedPath('/login')}>{copy.navigation.login}</Link>
          <Link href={localizedPath('/register')}>{copy.navigation.createAccount}</Link>
          <Link href={localizedPath('/login')}>{copy.navigation.openDemo}</Link>
        </nav>

        <div className='kaigo-front-footer-bottom'>
          <small>Copyright © {new Date().getFullYear()} Medic.pub. {copy.footer.rights}</small>
          <LocaleSwitcher
            locale={locale}
            label={copy.accessibility.languageSwitcher}
            className='kaigo-front-locale-switcher kaigo-front-locale-switcher--footer'
          />
        </div>
      </footer>
    </main>
  );
}
