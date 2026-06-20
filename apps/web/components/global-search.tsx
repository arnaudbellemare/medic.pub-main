'use client';

import { useGlobalSearch } from '@/hooks/use-global-search';
import { useI18n } from '@/locales/client';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { Badge } from '@repo/ui/components/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@repo/ui/components/dialog';
import { Input } from '@repo/ui/components/input';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { Calendar, FileText, Stethoscope, User } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

const typeIcons = {
  document: FileText,
  doctor: User,
  appointment: Calendar,
  diagnosis: Stethoscope
} as const;

export function GlobalSearch() {
  const t = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const { query, setQuery, data, isLoading, hasResults } = useGlobalSearch();

  const handleInputFocus = () => {
    setIsOpen(true);
  };

  const handleClose = () => {
    setIsOpen(false);
    setQuery('');
  };

  return (
    <>
      <div className='relative'>
        <Input
          Icon={MagnifyingGlassIcon}
          placeholder={t('globalSearch.placeholder')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={handleInputFocus}
          className='w-full'
        />
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className='max-h-[80vh] max-w-2xl border-border bg-popover shadow-xl'>
          <DialogHeader>
            <DialogTitle>{t('globalSearch.title')}</DialogTitle>
          </DialogHeader>

          <div className='space-y-4'>
            <Input
              Icon={MagnifyingGlassIcon}
              placeholder={t('globalSearch.placeholder')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoFocus
              className='w-full'
            />

            {isLoading && (
              <div className='flex items-center justify-center py-8'>
                <LoadingSpinner />
              </div>
            )}

            {query.length >= 2 && !isLoading && !hasResults && (
              <div className='rounded-lg border border-dashed border-border py-8 text-center text-sm text-muted-foreground'>
                <div>{t('globalSearch.noResults')} &quot;{query}&quot;</div>
                <div className='mt-2'>Try a patient document, appointment, doctor, or diagnosis name.</div>
              </div>
            )}

            {hasResults && (
              <div className='max-h-96 overflow-y-auto'>
                <div className='space-y-4'>
                  {data?.documents && data.documents.length > 0 && (
                    <div>
                      <h3 className='font-semibold text-sm mb-2 flex items-center gap-2'>
                        <FileText className='h-4 w-4 text-primary' />
                        {t('globalSearch.sections.documents')} ({data.documents.length})
                      </h3>
                      <div className='space-y-2'>
                        {data.documents.map((item) => (
                          <SearchResultItem key={`${item.type}-${item.id}`} item={item} onSelect={handleClose} />
                        ))}
                      </div>
                    </div>
                  )}

                  {data?.doctors && data.doctors.length > 0 && (
                    <div>
                      <h3 className='font-semibold text-sm mb-2 flex items-center gap-2'>
                        <User className='h-4 w-4 text-primary' />
                        {t('globalSearch.sections.doctors')} ({data.doctors.length})
                      </h3>
                      <div className='space-y-2'>
                        {data.doctors.map((item) => (
                          <SearchResultItem key={`${item.type}-${item.id}`} item={item} onSelect={handleClose} />
                        ))}
                      </div>
                    </div>
                  )}

                  {data?.appointments && data.appointments.length > 0 && (
                    <div>
                      <h3 className='font-semibold text-sm mb-2 flex items-center gap-2'>
                        <Calendar className='h-4 w-4 text-primary' />
                        {t('globalSearch.sections.appointments')} ({data.appointments.length})
                      </h3>
                      <div className='space-y-2'>
                        {data.appointments.map((item) => (
                          <SearchResultItem key={`${item.type}-${item.id}`} item={item} onSelect={handleClose} />
                        ))}
                      </div>
                    </div>
                  )}

                  {data?.diagnoses && data.diagnoses.length > 0 && (
                    <div>
                      <h3 className='font-semibold text-sm mb-2 flex items-center gap-2'>
                        <Stethoscope className='h-4 w-4 text-primary' />
                        {t('globalSearch.sections.diagnoses')} ({data.diagnoses.length})
                      </h3>
                      <div className='space-y-2'>
                        {data.diagnoses.map((item) => (
                          <SearchResultItem key={`${item.type}-${item.id}`} item={item} onSelect={handleClose} />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {query.length > 0 && query.length < 2 && (
              <div className='py-4 text-center text-sm text-muted-foreground'>{t('globalSearch.minChars')}</div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

interface SearchResultItemProps {
  item: {
    id: string;
    title: string;
    description: string;
    type: 'document' | 'doctor' | 'appointment' | 'diagnosis';
    href: string;
    createdAt?: string | null;
  };
  onSelect: () => void;
}

function SearchResultItem({ item, onSelect }: SearchResultItemProps) {
  const t = useI18n();
  const Icon = typeIcons[item.type];

  return (
    <Link href={item.href} onClick={onSelect}>
      <div className='flex cursor-pointer items-start gap-3 rounded-lg border border-black/5 bg-white/60 p-3 transition-colors hover:bg-white'>
        <div className='mt-0.5 rounded-md bg-primary/10 p-1.5'>
          <Icon className='h-4 w-4 text-muted-foreground' />
        </div>
        <div className='min-w-0 flex-1'>
          <div className='mb-1 flex items-center gap-2'>
            <p className='truncate text-sm font-medium'>{item.title}</p>
            <Badge variant='secondary' className='text-xs'>
              {t(`globalSearch.types.${item.type}`)}
            </Badge>
          </div>
          {item.description && <p className='text-sm text-muted-foreground line-clamp-2'>{item.description}</p>}
        </div>
      </div>
    </Link>
  );
}
