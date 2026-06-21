import '../globals.css';
import { Providers } from '@/components/providers';
import { I18nProviderClient } from '@/locales/client';
import { Metadata } from 'next';
import type { ReactNode } from 'react';

const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://app.medic.pub';

export const metadata: Metadata = {
  title: 'Medic.pub',
  description: 'Secure clinical workspace for patient records, documents, device imports, and patient portals.',
  metadataBase: new URL(appUrl),
  openGraph: {
    images: new URL('/opengraph-image.png', appUrl)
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
