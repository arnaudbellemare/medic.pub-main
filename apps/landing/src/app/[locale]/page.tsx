import Checklist from '@/components/checklist';
import { Container } from '@/components/container';
import CTA from '@/components/cta';
import FAQ from '@/components/faq';
import Features from '@/components/features';
import Footer from '@/components/footer';
import Header from '@/components/header';
import Hero from '@/components/hero';
import LandingTail from '@/components/landing-tail';
import Product from '@/components/product';
import Sponsors from '@/components/sponsors';
import { getLinks } from '@/data/links';
import { getI18n } from '@/locales/server';

export default async function Home() {
  const links = await getLinks();
  const t = await getI18n();

  return (
    <div className='relative'>
      <div className='fixed inset-0 -z-10 opacity-30'>
        <div className='w-[634px] h-screen left-[1440px] top-[634px] absolute bg-teal-400 rounded-full blur-[500px]' />
        <div className='w-[634px] h-screen left-0 top-[84px] absolute bg-teal-400 rounded-full blur-[500px]' />
        <div className='w-[634px] h-screen left-[693px] top-[583px] absolute bg-white rounded-full blur-[500px]' />
        <div className='w-[634px] h-screen left-[898px] top-0 absolute bg-rose-200 rounded-full blur-[500px]' />
      </div>

      <Container className='!py-4 !px-0 md:!px-6' id='home'>
        <Header links={links} />
      </Container>

      <Hero title={t('hero.title')} description={t('hero.description')} buttonText={t('hero.buttonText')} />

      <Container>
        <Sponsors />
      </Container>

      <Container id='product'>
        <Product />
      </Container>

      <Container id='features'>
        <Features />
      </Container>

      <Container variant='white' id='checklist'>
        <Checklist />
      </Container>

      <Container variant='white' id='faq'>
        <FAQ />
      </Container>

      <Container variant='white'>
        <CTA />
      </Container>

      <Container variant='dark-blue' id='contact'>
        <LandingTail />
        <Footer links={links} />
      </Container>
    </div>
  );
}
