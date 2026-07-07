'use client';

import { Badge, BadgeProps } from '@repo/ui/components/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@repo/ui/components/dialog';
import { cn } from '@repo/ui/lib/utils';
import { ChevronDown, PanelRightClose } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useId, useState } from 'react';
import type { ComponentProps, MouseEventHandler, ReactNode } from 'react';

type DivProps = ComponentProps<'div'>;
type BadgeVariant = BadgeProps['variant'];

export const MedicSurface = ({ className, ...props }: DivProps) => (
  <div className={cn('rounded-lg border border-border bg-card shadow-sm', className)} {...props} />
);

export const MedicPanel = ({ className, ...props }: DivProps) => (
  <section className={cn('rounded-lg border border-border bg-card shadow-sm', className)} {...props} />
);

export const MedicToolbar = ({ className, ...props }: DivProps) => (
  <div className={cn('rounded-lg border border-border bg-card p-3 shadow-sm', className)} {...props} />
);

export const MedicMetric = ({
  icon: Icon,
  label,
  value,
  variant = 'outline',
  className
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  variant?: BadgeVariant;
  className?: string;
}) => (
  <MedicSurface className={cn('p-4', className)}>
    <div className='flex min-h-20 items-start justify-between gap-3'>
      <div className='min-w-0'>
        <div className='line-clamp-2 text-sm font-medium leading-5 text-muted-foreground'>{label}</div>
        <div className='mt-2 text-2xl font-semibold tabular-nums'>{value}</div>
      </div>
      <Badge variant={variant} className='shrink-0'>
        <Icon aria-hidden='true' className='size-3.5' />
      </Badge>
    </div>
  </MedicSurface>
);

export const MedicStatusBadge = ({
  children,
  variant = 'outline',
  icon: Icon,
  className
}: {
  children: ReactNode;
  variant?: BadgeVariant;
  icon?: LucideIcon;
  className?: string;
}) => (
  <Badge variant={variant} className={cn('max-w-full', className)}>
    {Icon && <Icon aria-hidden='true' className='size-3.5' />}
    {children}
  </Badge>
);

export const MedicWorklistRow = ({
  onClick,
  selected,
  children,
  className
}: {
  onClick?: MouseEventHandler<HTMLButtonElement>;
  selected?: boolean;
  children: ReactNode;
  className?: string;
}) => {
  const rowClassName = cn(
    'block w-full border-b border-border p-4 text-left transition-colors last:border-b-0 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
    selected && 'bg-primary/5',
    className
  );

  if (onClick) {
    return (
      <button type='button' aria-current={selected ? 'true' : undefined} className={rowClassName} onClick={onClick}>
        {children}
      </button>
    );
  }

  return <div className={rowClassName}>{children}</div>;
};

export const MedicClinicalDetail = ({ label, value }: { label: string; value?: string | null }) => (
  <div>
    <div className='text-xs font-medium uppercase text-muted-foreground'>{label}</div>
    <div className='mt-1 rounded-lg border border-border bg-muted/25 p-3 text-sm text-pretty'>{value || '-'}</div>
  </div>
);

export const MedicSidePanel = ({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  className
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent
      className={cn(
        'inset-y-0 left-auto right-0 top-0 flex h-dvh w-full max-w-[520px] translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-y-0 border-l border-r-0 bg-background p-0 shadow-xl duration-200 data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right sm:rounded-none',
        className
      )}
    >
      <DialogHeader className='border-b border-border px-5 py-4 pr-14 text-left'>
        <DialogTitle className='text-base font-semibold leading-6'>{title}</DialogTitle>
        {description ? <DialogDescription className='text-sm leading-5'>{description}</DialogDescription> : null}
      </DialogHeader>
      <div className='min-h-0 flex-1 overflow-y-auto px-5 py-4'>{children}</div>
      {footer ? <div className='border-t border-border bg-muted/15 px-5 py-4'>{footer}</div> : null}
    </DialogContent>
  </Dialog>
);

export const MedicExpandableToolbar = ({
  title = 'Filters',
  summary,
  defaultOpen = false,
  children,
  actions,
  className
}: {
  title?: string;
  summary?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
  actions?: ReactNode;
  className?: string;
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();

  return (
    <MedicToolbar className={cn('space-y-3 p-3', className)}>
      <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <button
          type='button'
          className='flex min-w-0 items-center gap-2 rounded-md px-1 py-1 text-left text-sm font-medium outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring'
          aria-expanded={open}
          aria-controls={contentId}
          onClick={() => setOpen((current) => !current)}
        >
          <ChevronDown
            aria-hidden='true'
            className={cn('size-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')}
          />
          <span className='truncate'>{title}</span>
          {summary ? <span className='truncate text-muted-foreground'>{summary}</span> : null}
        </button>
        {actions ? <div className='flex shrink-0 flex-wrap gap-2'>{actions}</div> : null}
      </div>
      {open ? (
        <div id={contentId} className='border-t border-border pt-3'>
          {children}
        </div>
      ) : null}
    </MedicToolbar>
  );
};

export const MedicDisclosure = ({
  title,
  children,
  defaultOpen = false,
  className
}: {
  title: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();

  return (
    <div className={cn('rounded-lg border border-border bg-card', className)}>
      <button
        type='button'
        aria-expanded={open}
        aria-controls={contentId}
        className='flex w-full items-center justify-between gap-3 rounded-lg px-4 py-3 text-left text-sm font-medium transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
        onClick={() => setOpen((current) => !current)}
      >
        <span className='min-w-0 text-pretty'>{title}</span>
        <PanelRightClose
          aria-hidden='true'
          className={cn('size-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-90')}
        />
      </button>
      {open ? (
        <div id={contentId} className='border-t border-border px-4 py-3 text-sm text-muted-foreground'>
          {children}
        </div>
      ) : null}
    </div>
  );
};
