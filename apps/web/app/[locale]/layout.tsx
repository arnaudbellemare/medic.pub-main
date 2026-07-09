import '../globals.css';
import { Providers } from '@/components/providers';
import { I18nProviderClient } from '@/locales/client';
import { Metadata } from 'next';
import type { ReactNode } from 'react';

const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://app.medic.pub';

export const metadata: Metadata = {
  title: 'Medic.pub | Hospital Operating Layer',
  description:
    'Coordinate admissions, clinical handoffs, billing, insurance, ERP sync, and patient access in one hospital operations layer.',
  metadataBase: new URL(appUrl),
  openGraph: {
    title: 'Medic.pub | Hospital Operating Layer',
    description:
      'Coordinate admissions, clinical handoffs, billing, insurance, ERP sync, and patient access in one hospital operations layer.',
    images: new URL('/opengraph-image.png', appUrl)
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Medic.pub | Hospital Operating Layer',
    description:
      'Coordinate admissions, clinical handoffs, billing, insurance, ERP sync, and patient access in one hospital operations layer.',
    images: [new URL('/opengraph-image.png', appUrl)]
  },
  icons: {
    icon: '/favicon.ico'
  }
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
