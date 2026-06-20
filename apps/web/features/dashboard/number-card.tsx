import { Card, CardContent } from '@repo/ui/components/card';

export const NumberCard = ({ title, number, icon }: { title: string; number: number; icon: React.ReactNode }) => {
  return (
    <Card className='min-w-0'>
      <CardContent className='flex min-h-20 items-center justify-between gap-3'>
        <dl className='min-w-0'>
          <dt className='line-clamp-2 text-sm font-medium leading-5 text-muted-foreground'>{title}</dt>
          <dd className='mt-1 text-2xl font-semibold tabular-nums text-foreground'>{number}</dd>
        </dl>
        <div className='flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/40 text-primary'>
          {icon}
        </div>
      </CardContent>
    </Card>
  );
};
