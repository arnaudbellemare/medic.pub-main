'use client';

import { useI18n } from '@/locales/client';
import { H2 } from '@repo/ui/components/typography';
import { useState } from 'react';

const ArrowIcon = ({ open }: { open: boolean }) => (
  <svg
    width='28'
    height='28'
    viewBox='0 0 24 24'
    className={`text-emerald-500 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
    fill='none'
    xmlns='http://www.w3.org/2000/svg'
  >
    <circle cx='12' cy='12' r='11' stroke='currentColor' strokeWidth='2' />
    <path
      d='M8 11l4 4 4-4'
      stroke='currentColor'
      strokeWidth='2'
      strokeLinecap='round'
      strokeLinejoin='round'
      className={open ? 'origin-center rotate-180' : ''}
    />
  </svg>
);

const FAQSection = () => {
  const [open, setOpen] = useState<number | null>(null);
  const t = useI18n();

  const faqs = [
    {
      q: t('faq.question1'),
      a: t('faq.answer1')
    },
    {
      q: t('faq.question2'),
      a: t('faq.answer2')
    },
    {
      q: t('faq.question3'),
      a: t('faq.answer3')
    },
    {
      q: t('faq.question4'),
      a: t('faq.answer4')
    },
    {
      q: t('faq.question5'),
      a: t('faq.answer5')
    }
  ];

  return (
    <section className='grid gap-16 md:grid-cols-2'>
      <div>
        <span className='inline-block rounded-full bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-600'>
          {t('faq.badge')}
        </span>

        <H2 className='mt-6'>{t('faq.title')}</H2>

        <p className='mt-8 max-w-md text-lg text-slate-600'>{t('faq.description')}</p>
      </div>

      <div className='flex flex-col divide-y divide-slate-200'>
        {faqs.map(({ q, a }, idx) => {
          const isOpen = open === idx;
          return (
            <button
              key={q}
              onClick={() => setOpen(isOpen ? null : idx)}
              className='py-6 text-left focus:outline-none cursor-pointer'
            >
              <div className='flex items-start justify-between gap-4'>
                <h3 className='text-xl font-semibold text-slate-800'>{q}</h3>
                <ArrowIcon open={isOpen} />
              </div>

              {isOpen && <p className='mt-4 max-w-lg text-slate-600 leading-relaxed'>{a}</p>}
            </button>
          );
        })}
      </div>
    </section>
  );
};

export default FAQSection;
