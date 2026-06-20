'use client';

import { useI18n } from '@/locales/client';
import { Logo } from '@repo/ui/components/logo';
import Link from 'next/link';

const Footer = ({ links }: { links: { href: string; label: string }[] }) => {
  const t = useI18n();

  return (
    <footer className='mt-24 border-t border-white/10 pt-16 text-sm text-slate-400'>
      <div className='mx-auto grid max-w-7xl gap-10 px-6 md:grid-cols-[240px_1fr_1fr]'>
        {/* Logo + newsletter */}
        <div className='flex flex-col gap-6'>
          <Logo />
          <p className='text-white text-center'>{t('footer.tagline')}</p>
        </div>

        {/* Navigation */}
        <div>
          <h4 className='mb-4 font-semibold text-white'>{t('footer.navigation')}</h4>
          <ul className='space-y-2'>
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className='hover:text-white'>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Need help */}
        <div>
          <h4 className='mb-4 font-semibold text-white'>{t('footer.needHelp')}</h4>
          <ul className='space-y-2'>
            <li>
              <a href='mailto:contact@medic.pub' className='hover:text-white'>
                contact@medic.pub
              </a>
            </li>
            <li>
              <a href='#privacy' className='hover:text-white'>
                {t('footer.privacyPolicy')}
              </a>
            </li>
            <li>
              <a href='#terms' className='hover:text-white'>
                {t('footer.termsConditions')}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className='mt-12 border-t border-white/10 py-6 text-center text-xs'>
        <span className='mr-3'>{t('footer.copyright')}</span>
        <a href='#terms' className='hover:text-white'>
          {t('footer.termsAndConditions')}
        </a>
        <span className='mx-2'>•</span>
        <a href='#privacy' className='hover:text-white'>
          {t('footer.privacyPolicy')}
        </a>
      </div>
    </footer>
  );
};

export default Footer;
