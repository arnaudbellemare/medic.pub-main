'use client';

import { useI18n } from '@/locales/client';
import { Logo } from '@repo/ui/components/logo';
import { H2 } from '@repo/ui/components/typography';
import Image from 'next/image';
import { useState } from 'react';

const avatars = [
  { src: '/avatar-1.png', alt: 'User 1' },
  { src: '/avatar-2.png', alt: 'User 2' },
  { src: '/avatar-3.png', alt: 'User 3' },
  { src: '/avatar-4.png', alt: 'User 4' }
];

export default function LandingTail() {
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const t = useI18n();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const mailto = `mailto:contact@medic.pub?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(`${message}\n\nFrom: ${email}`)}`;

    window.location.href = mailto;
  };

  return (
    <section className='mx-auto grid max-w-7xl gap-16 px-6 md:grid-cols-2'>
      {/* Témoignage + avatars */}
      <div className='flex flex-col gap-10'>
        <div>
          <H2 className='text-white'>{t('landingTail.title')}</H2>
          <p className='mt-4 max-w-md text-lg text-white'>{t('landingTail.description')}</p>
        </div>

        <figure className='space-y-6 text-white'>
          <svg width='48' height='48' viewBox='0 0 48 48' fill='none' xmlns='http://www.w3.org/2000/svg'>
            <path
              d='M12 24a12 12 0 0 1 12-12v8a4 4 0 0 0-4 4h-8Zm12 0a12 12 0 0 1 12-12v8a4 4 0 0 0-4 4h-8Z'
              fill='currentColor'
            />
          </svg>

          <blockquote className='text-lg leading-relaxed text-white'>{t('landingTail.testimonial.text')}</blockquote>
          <figcaption className='text-white'>{t('landingTail.testimonial.author')}</figcaption>
        </figure>

        <div className='flex items-center gap-4'>
          {avatars.map(({ src, alt }) => (
            <Image
              key={src}
              src={src}
              alt={alt}
              width={48}
              height={48}
              className='rounded-full object-cover ring-2 ring-slate-700'
            />
          ))}
        </div>
      </div>

      {/* Carte Get Started */}
      <div className='flex items-center justify-center'>
        <form onSubmit={handleSubmit} className='w-full max-w-md rounded-2xl bg-[#253657] p-10 shadow-lg backdrop-blur'>
          <div className='mx-auto mb-8 flex justify-center'>
            <Logo />
          </div>

          <h3 className='mb-8 text-center text-2xl font-semibold text-white'>{t('landingTail.form.title')}</h3>

          <label className='mb-2 block text-sm font-medium text-slate-300'>{t('landingTail.form.email')}</label>
          <input
            type='email'
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t('landingTail.form.emailPlaceholder')}
            className='mb-6 w-full rounded-md bg-white/90 px-4 py-3 text-slate-800 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary'
          />

          <label className='mb-2 block text-sm font-medium text-slate-300'>{t('landingTail.form.subject')}</label>
          <input
            type='text'
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder={t('landingTail.form.subjectPlaceholder')}
            className='mb-6 w-full rounded-md bg-white/90 px-4 py-3 text-slate-800 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary'
          />

          <label className='mb-2 block text-sm font-medium text-slate-300'>{t('landingTail.form.message')}</label>
          <textarea
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={t('landingTail.form.messagePlaceholder')}
            rows={4}
            className='mb-8 w-full resize-none rounded-md bg-white/90 px-4 py-3 text-slate-800 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary'
          />

          <button
            type='submit'
            className='w-full rounded-md bg-pink-600 py-3 text-center font-semibold text-white transition hover:bg-pink-700'
          >
            {t('landingTail.form.submitButton')}
          </button>
        </form>
      </div>
    </section>
  );
}
