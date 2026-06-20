import { I18nProviderClient } from '../../locales/client';
import { getScopedI18n } from '@/locales/server';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getScopedI18n('meta');
  return {
    title: t('title'),
    description: t('description'),
    keywords: [
      t('keywords1'),
      t('keywords2'),
      t('keywords3'),
      t('keywords4'),
      t('keywords5'),
      t('keywords6'),
      t('keywords7'),
      t('keywords8'),
      t('keywords9'),
      t('keywords10'),
      t('keywords11'),
      t('keywords12'),
      t('keywords13'),
      t('keywords14')
    ],
    metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://medic.pub'),
    openGraph: {
      images: 'opengraph-image.png'
    }
  };
}

export default async function RootLayout({
  children,
  params
}: Readonly<{
  children: ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  return <I18nProviderClient locale={locale}>{children}</I18nProviderClient>;
}
