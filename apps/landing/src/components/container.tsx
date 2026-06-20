import { cn } from '@repo/ui/lib/utils';

export const Container = ({
  children,
  className,
  variant,
  id
}: {
  children: React.ReactNode;
  className?: string;
  variant?: 'default' | 'white' | 'dark-blue';
  id?: string;
}) => {
  return (
    <section
      id={id}
      className={cn('w-full', variant === 'white' && 'bg-white', variant === 'dark-blue' && 'bg-[#161C28]')}
    >
      <div className={cn('w-full px-6 max-w-5xl mx-auto py-20', className)}>{children}</div>
    </section>
  );
};
