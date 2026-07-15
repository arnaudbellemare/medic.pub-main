import '../globals.css';
import { Providers } from '@/components/providers';
import { getHomeCopy } from '@/content/home-copy';
import { I18nProviderClient } from '@/locales/client';
import { Metadata } from 'next';
import type { ReactNode } from 'react';

const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://app.medic.pub';

export const generateMetadata = async ({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> => {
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
    },
    icons: { icon: '/favicon.ico' }
  };
};

const RootLayout = async ({
  children,
  params
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) => {
  const { locale } = await params;

  return (
    <html lang={locale}>
      <body className='bg-background font-sans antialiased'>
        <I18nProviderClient locale={locale}>
          <Providers>{children}</Providers>
        </I18nProviderClient>
      </body>
    </html>
  );
};

export default RootLayout;
