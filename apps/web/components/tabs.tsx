'use client';

import { cn } from '@repo/ui/lib/utils';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useMemo } from 'react';

export const Tabs = ({
  links
}: {
  links: {
    href: string;
    label: string;
  }[];
}) => {
  const pathname = usePathname();

  const currentTab = useMemo(() => {
    const fullPathName = pathname.includes('/fr/') ? pathname.replace('/fr/', '/') : pathname;
    const tab = links.filter(({ href }) => fullPathName.startsWith(href));

    if (tab.length === 1) {
      return tab[0];
    }

    if (tab.length > 1) {
      return tab.sort((a, b) => b.href.length - a.href.length)[0];
    }

    return links[0];
  }, [links, pathname]);

  return (
    <nav
      aria-label='Section navigation'
      className='w-full overflow-hidden rounded-lg border border-border bg-card p-1 shadow-sm'
    >
      <div className='overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
        <div className='flex min-w-max items-center gap-1'>
          {links.map(({ href, label }) => (
            <Link
              className={cn(
                'mb-0 shrink-0 rounded-md px-3 py-2 text-center text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:px-4',
                currentTab?.href === href && 'bg-primary text-primary-foreground shadow-sm'
              )}
              key={href}
              href={href}
              aria-current={currentTab?.href === href ? 'page' : undefined}
            >
              {label}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
};
