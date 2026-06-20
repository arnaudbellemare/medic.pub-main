import { useI18n } from '@/locales/client';
import { ChevronDoubleRightIcon } from '@heroicons/react/24/solid';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/components/card';
import { H4, Muted, Small } from '@repo/ui/components/typography';
import Link from 'next/link';

export const ListCard = ({
  title,
  href,
  items
}: {
  title: string;
  href: string;
  items: {
    title: string;
    subtitle: string;
    href: string;
    icon?: React.ReactNode;
  }[];
}) => {
  const t = useI18n();

  return (
    <Card className='flex flex-col !gap-3'>
      <CardHeader className='flex flex-row flex-wrap items-center justify-between gap-3'>
        <CardTitle className='text-base'>{title}</CardTitle>

        <Link href={href} className='flex items-center gap-1 rounded-md px-2 py-1 transition-colors hover:bg-muted'>
          <Small className='font-medium text-primary'>{t('dashboard.labels.viewAll')}</Small>
          <ChevronDoubleRightIcon className='text-primary h-4 w-4' />
        </Link>
      </CardHeader>

      <CardContent className='flex flex-col gap-1'>
        <div className='border-t border-border' />
        {items.slice(0, 2).map((item) => (
          <Link
            href={item.href}
            key={item.title}
            className='flex gap-3 rounded-lg p-2.5 transition-colors hover:bg-muted'
          >
            <div className='flex min-w-0 flex-1 items-center gap-3'>
              {item.icon}

              <div className='min-w-0 flex-1 overflow-hidden'>
                <H4 className='overflow-hidden text-ellipsis whitespace-nowrap text-sm'>{item.title}</H4>
                <Muted>{item.subtitle}</Muted>
              </div>
            </div>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
};
