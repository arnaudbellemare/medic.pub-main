import { useI18n } from '@/locales/client';
import { Button } from '@repo/ui/components/button';
import { Card } from '@repo/ui/components/card';
import { H3 } from '@repo/ui/components/typography';
import { cn } from '@repo/ui/lib/utils';
import { Check, CircleDot } from 'lucide-react';
import Link from 'next/link';

export const ChecklistCard = ({
  list,
  title
}: {
  list: {
    title: string;
    isChecked: boolean;
    href: string;
  }[];
  title: string;
}) => {
  const t = useI18n();
  const completedCount = list.filter((item) => item.isChecked).length;
  const percentage = list.length > 0 ? (completedCount / list.length) * 100 : 0;

  return (
    <Card>
      <div className='flex flex-col gap-4 px-5'>
        <div className='flex items-center justify-between gap-3'>
          <div className='flex items-center gap-2'>
            <div className='flex h-9 w-9 items-center justify-center rounded-lg border border-black/5 bg-white/75 text-primary'>
              <CircleDot className='h-4 w-4' />
            </div>
            <H3>{title}</H3>
          </div>

          <p className='text-lg font-semibold tabular-nums'>
            {percentage.toFixed(0)}%{' '}
            <span className='text-sm font-medium text-muted-foreground'>{t('dashboard.checklist.completed')}</span>
          </p>
        </div>

        <div className='h-2 w-full overflow-hidden rounded-full bg-black/[0.06]'>
          <div
            className='h-full rounded-full bg-primary transition-[width] duration-300'
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>

      <div className='flex flex-col gap-3 p-5'>
        {list.map((item) => (
          <div key={item.title} className='flex items-center gap-4 rounded-lg border border-black/5 bg-white/45 p-3'>
            <div
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-full',
                item.isChecked && 'border border-primary bg-primary text-white',
                !item.isChecked && 'border border-black/10 bg-white'
              )}
            >
              {item.isChecked && <Check className='h-4 w-4 text-white' />}
            </div>
            <div className='flex w-full flex-wrap items-center justify-between gap-2'>
              <span className='text-sm font-medium'>{item.title}</span>
              {!item.isChecked && (
                <Link href={item.href}>
                  <Button size='sm' variant='outline'>
                    {t('dashboard.checklist.start')}
                  </Button>
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
};
