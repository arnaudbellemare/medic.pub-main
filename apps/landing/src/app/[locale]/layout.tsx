import { I18nProviderClient } from '../../locales/client';
import { getHomeCopy } from '@/content/home-copy';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://www.medic.pub';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const { metadata } = getHomeCopy(locale);

  return {
    title: metadata.title,
    description: metadata.description,
    metadataBase: new URL(appUrl),
    alternates: {
      canonical: `/${locale}`,
      languages: { en: '/en', fr: '/fr' }
    },
    openGraph: {
      title: metadata.title,
      description: metadata.description,
      locale: locale === 'fr' ? 'fr_CA' : 'en_CA',
      images: new URL('/opengraph-image.png', appUrl)
    },
    twitter: {
      card: 'summary_large_image',
      title: metadata.title,
      description: metadata.description,
      images: [new URL('/opengraph-image.png', appUrl)]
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
