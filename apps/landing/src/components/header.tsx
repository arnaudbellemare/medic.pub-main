'use client';

import { ChangeLocale } from './change-locale';
import { getAppUrl } from '@/lib/app-url';
import { useI18n } from '@/locales/client';
import { Button } from '@repo/ui/components/button';
import { Logo } from '@repo/ui/components/logo';
import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

const Header = ({ links }: { links: { href: string; label: string }[] }) => {
  const t = useI18n();
  const [open, setOpen] = useState(false);

  return (
    <header className='sticky top-0 z-40 w-full bg-white md:bg-transparent backdrop-blur-lg'>
      <div className='mx-auto flex max-w-7xl items-center justify-between py-4'>
        {/* Logo */}
        <Link href='/' className='flex items-center gap-2'>
          <Logo />
          <span className='text-2xl font-bold'>Medic.pub</span>
        </Link>

        {/* Desktop nav */}
        <nav className='hidden items-center gap-6 md:flex'>
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className='text-sm font-semibold text-gray-600 transition hover:text-secondary'
            >
              {label}
            </Link>
          ))}
        </nav>

        {/* Desktop actions */}
        <div className='hidden items-center gap-4 md:flex'>
          <a href={getAppUrl('/register')} target='_blank' rel='noopener noreferrer'>
            <Button className='font-semibold' variant='secondary'>
              {t('header.signup')}
            </Button>
          </a>

          <ChangeLocale />
        </div>

        {/* Mobile burger */}
        <button aria-label='Toggle navigation' className='md:hidden' onClick={() => setOpen(!open)}>
          {open ? <X size={28} /> : <Menu size={28} />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className='md:hidden'>
          <nav className='space-y-4 border-t border-gray-200 px-6 py-4'>
            {links.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                className='block text-base font-medium text-gray-700 hover:text-gray-900'
              >
                {label}
              </Link>
            ))}
            <div className='mt-4 flex flex-col gap-3'>
              <a href={getAppUrl('/register')} target='_blank' rel='noopener noreferrer'>
                <Button variant='secondary' onClick={() => setOpen(false)}>
                  {t('header.signup')}
                </Button>
              </a>

              <ChangeLocale />
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};

export default Header;
