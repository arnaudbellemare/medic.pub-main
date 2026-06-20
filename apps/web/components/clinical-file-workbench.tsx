'use client';

import { MedicPanel, MedicStatusBadge, MedicWorklistRow } from './medic-design-system';
import { Badge, BadgeProps } from '@repo/ui/components/badge';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { cn } from '@repo/ui/lib/utils';
import { format } from 'date-fns';
import {
  Archive,
  CheckCircle2,
  ChevronRight,
  Columns3,
  ExternalLink,
  FileText,
  Folder,
  Inbox,
  LayoutGrid,
  List,
  Search,
  ShieldCheck,
  type LucideIcon
} from 'lucide-react';
import { ReactNode, useEffect, useMemo, useState } from 'react';

type BadgeVariant = BadgeProps['variant'];

export type ClinicalFileView = {
  id: string;
  label: string;
  icon?: LucideIcon;
};

export type ClinicalFileFolder = {
  id: string;
  label: string;
  description: string;
  icon?: LucideIcon;
};

export type ClinicalFileItem = {
  id: string;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  sourceKey?: string | null;
  fileName?: string | null;
  fileExtension?: string | null;
  sizeLabel?: string | null;
  contentType?: string | null;
  typeLabel: string;
  statusLabel: string;
  statusVariant?: BadgeVariant;
  folderId: string;
  viewIds: string[];
  timestamp?: string | null;
  createdAt?: string | null;
};

type ClinicalFileWorkbenchProps = {
  title: string;
  subtitle: string;
  addAction?: ReactNode;
  views: ClinicalFileView[];
  folders: ClinicalFileFolder[];
  items: ClinicalFileItem[];
  isLoading?: boolean;
  emptyLabel: string;
  previewTitle: string;
  previewActions?: (item: ClinicalFileItem) => ReactNode;
  labels?: Partial<{
    folders: string;
    allFolders: string;
    searchFiles: string;
    searchPlaceholder: string;
    sourceKey: string;
    documentDate: string;
    added: string;
    securePreview: string;
    noDescription: string;
    selectItem: string;
    root: string;
    listView: string;
    gridView: string;
    items: string;
    name: string;
    status: string;
    type: string;
    date: string;
    fileDetails: string;
    filePreview: string;
    contentType: string;
    size: string;
  }>;
};

const defaultViewIcons: Record<string, LucideIcon> = {
  all: Inbox,
  review: ShieldCheck,
  shared: CheckCircle2,
  archived: Archive
};

const formatClinicalDate = (date?: string | null) => {
  if (!date) return '-';
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime()) ? '-' : format(parsedDate, 'dd/MM/yyyy');
};

export const ClinicalFileWorkbench = ({
  title,
  subtitle,
  addAction,
  views,
  folders,
  items,
  isLoading,
  emptyLabel,
  previewTitle,
  previewActions,
  labels
}: ClinicalFileWorkbenchProps) => {
  const copy = {
    folders: 'Folders',
    allFolders: 'All folders',
    searchFiles: 'Search files',
    searchPlaceholder: 'Search documents, sources, types...',
    sourceKey: 'Source key',
    documentDate: 'Document date',
    added: 'Added',
    securePreview: 'Secure preview placeholder',
    noDescription: 'No description provided.',
    selectItem: 'Select a document to inspect details, source, and actions.',
    root: 'Patient files',
    listView: 'List view',
    gridView: 'Grid view',
    items: 'items',
    name: 'Name',
    status: 'Status',
    type: 'Type',
    date: 'Date',
    fileDetails: 'File details',
    filePreview: 'File preview',
    contentType: 'Content type',
    size: 'Size',
    ...labels
  };
  const [activeView, setActiveView] = useState(views[0]?.id ?? 'all');
  const [activeFolder, setActiveFolder] = useState<string>('all');
  const [displayMode, setDisplayMode] = useState<'list' | 'grid'>('list');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return items.filter((item) => {
      const matchesView = activeView === 'all' || item.viewIds.includes(activeView);
      const matchesFolder = activeFolder === 'all' || item.folderId === activeFolder;
      const matchesQuery =
        normalizedQuery.length === 0 ||
        [item.title, item.subtitle, item.description, item.sourceKey, item.typeLabel, item.statusLabel].some((value) =>
          (value ?? '').toLowerCase().includes(normalizedQuery)
        );

      return matchesView && matchesFolder && matchesQuery;
    });
  }, [activeFolder, activeView, items, query]);

  useEffect(() => {
    if (filteredItems.length === 0) {
      setSelectedId(null);
      return;
    }

    if (!selectedId || !filteredItems.some((item) => item.id === selectedId)) {
      setSelectedId(filteredItems[0]!.id);
    }
  }, [filteredItems, selectedId]);

  const selectedItem = filteredItems.find((item) => item.id === selectedId) ?? filteredItems[0] ?? null;
  const activeViewLabel = views.find((view) => view.id === activeView)?.label ?? activeView;
  const activeFolderData = folders.find((folder) => folder.id === activeFolder);
  const activeFolderLabel = activeFolder === 'all' ? copy.allFolders : (activeFolderData?.label ?? activeFolder);
  const folderCounts = new Map<string, number>();
  const viewCounts = new Map<string, number>();

  items.forEach((item) => {
    folderCounts.set(item.folderId, (folderCounts.get(item.folderId) ?? 0) + 1);
    item.viewIds.forEach((viewId) => viewCounts.set(viewId, (viewCounts.get(viewId) ?? 0) + 1));
  });

  return (
    <div className='mx-auto flex w-full max-w-[1500px] flex-col gap-5'>
      <div className='flex flex-col gap-3 md:flex-row md:items-start md:justify-between'>
        <div className='min-w-0'>
          <h1 className='text-2xl font-semibold tracking-normal'>{title}</h1>
          <p className='mt-2 max-w-3xl text-sm text-pretty text-muted-foreground'>{subtitle}</p>
        </div>
        {addAction}
      </div>

      <MedicPanel className='overflow-hidden'>
        <div className='grid min-h-[720px] lg:grid-cols-[260px_minmax(0,1fr)_380px]'>
          <aside className='border-b border-border bg-muted/15 p-3 lg:border-b-0 lg:border-r'>
            <div className='space-y-1'>
              {views.map((view) => {
                const Icon = view.icon ?? defaultViewIcons[view.id] ?? Inbox;
                const isActive = activeView === view.id;

                return (
                  <button
                    key={view.id}
                    type='button'
                    className={cn(
                      'flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition-colors',
                      isActive ? 'bg-card text-foreground shadow-sm ring-1 ring-border' : 'text-muted-foreground hover:bg-card/70'
                    )}
                    onClick={() => setActiveView(view.id)}
                  >
                    <span className='flex min-w-0 items-center gap-2'>
                      <Icon className='size-4 shrink-0' />
                      <span className='truncate font-medium'>{view.label}</span>
                    </span>
                    <span className='text-xs tabular-nums'>{view.id === 'all' ? items.length : (viewCounts.get(view.id) ?? 0)}</span>
                  </button>
                );
              })}
            </div>

            <div className='mt-5 border-t border-border pt-4'>
              <div className='mb-2 px-3 text-xs font-semibold uppercase text-muted-foreground'>{copy.folders}</div>
              <button
                type='button'
                className={cn(
                  'flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition-colors',
                  activeFolder === 'all' ? 'bg-card text-foreground shadow-sm ring-1 ring-border' : 'text-muted-foreground hover:bg-card/70'
                )}
                onClick={() => setActiveFolder('all')}
              >
                <span className='flex min-w-0 items-center gap-2'>
                  <Folder className='size-4 shrink-0' />
                  <span className='truncate font-medium'>{copy.allFolders}</span>
                </span>
                <span className='text-xs tabular-nums'>{items.length}</span>
              </button>
              <div className='mt-1 space-y-1'>
                {folders.map((folder) => {
                  const Icon = folder.icon ?? Folder;
                  const isActive = activeFolder === folder.id;

                  return (
                    <button
                      key={folder.id}
                      type='button'
                      className={cn(
                        'flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition-colors',
                        isActive ? 'bg-card text-foreground shadow-sm ring-1 ring-border' : 'text-muted-foreground hover:bg-card/70'
                      )}
                      onClick={() => setActiveFolder(folder.id)}
                    >
                      <span className='flex min-w-0 items-center gap-2'>
                        <Icon className='size-4 shrink-0' />
                        <span className='truncate font-medium'>{folder.label}</span>
                      </span>
                      <span className='text-xs tabular-nums'>{folderCounts.get(folder.id) ?? 0}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          <section className='flex min-w-0 flex-col border-b border-border lg:border-b-0 lg:border-r'>
            <div className='border-b border-border'>
              <div className='flex flex-col gap-3 p-3 xl:flex-row xl:items-center xl:justify-between'>
                <div className='min-w-0'>
                  <div className='flex min-w-0 flex-wrap items-center gap-1 text-sm text-muted-foreground'>
                    <span className='font-medium text-foreground'>{copy.root}</span>
                    <ChevronRight className='size-3.5' />
                    <span>{activeViewLabel}</span>
                    <ChevronRight className='size-3.5' />
                    <span className='truncate'>{activeFolderLabel}</span>
                  </div>
                  <div className='mt-1 text-xs text-muted-foreground'>
                    {filteredItems.length} {copy.items}
                  </div>
                </div>
                <div className='flex items-center gap-2'>
                  <div className='inline-flex rounded-md border border-border bg-background p-0.5'>
                    <button
                      type='button'
                      aria-label={copy.listView}
                      aria-pressed={displayMode === 'list'}
                      className={cn(
                        'rounded px-2 py-1.5 text-muted-foreground transition-colors',
                        displayMode === 'list' && 'bg-card text-foreground shadow-sm'
                      )}
                      onClick={() => setDisplayMode('list')}
                    >
                      <List className='size-4' />
                    </button>
                    <button
                      type='button'
                      aria-label={copy.gridView}
                      aria-pressed={displayMode === 'grid'}
                      className={cn(
                        'rounded px-2 py-1.5 text-muted-foreground transition-colors',
                        displayMode === 'grid' && 'bg-card text-foreground shadow-sm'
                      )}
                      onClick={() => setDisplayMode('grid')}
                    >
                      <LayoutGrid className='size-4' />
                    </button>
                  </div>
                </div>
              </div>

              <div className='border-t border-border p-3'>
                <label className='flex h-10 items-center gap-2 rounded-md border border-border bg-background px-3 text-sm'>
                  <Search className='size-4 text-muted-foreground' />
                  <span className='sr-only'>{copy.searchFiles}</span>
                  <input
                    className='min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground'
                    placeholder={copy.searchPlaceholder}
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </label>
              </div>
            </div>

            {isLoading ? (
              <div className='flex flex-1 items-center justify-center p-8'>
                <LoadingSpinner />
              </div>
            ) : filteredItems.length === 0 ? (
              <div className='flex flex-1 items-center justify-center p-8 text-center text-sm text-muted-foreground'>
                {emptyLabel}
              </div>
            ) : (
              <div className='min-h-0 flex-1 overflow-auto'>
                {activeFolder === 'all' && !query.trim() && (
                  <div className='grid gap-3 border-b border-border p-3 md:grid-cols-2 xl:grid-cols-4'>
                    {folders.map((folder) => {
                      const Icon = folder.icon ?? Folder;
                      const count = folderCounts.get(folder.id) ?? 0;

                      return (
                        <button
                          key={folder.id}
                          type='button'
                          className='rounded-lg border border-border bg-card p-3 text-left transition-colors hover:bg-muted/35'
                          onClick={() => setActiveFolder(folder.id)}
                        >
                          <div className='flex items-start justify-between gap-3'>
                            <span className='rounded-md border border-border bg-background p-2 text-muted-foreground'>
                              <Icon className='size-4' />
                            </span>
                            <span className='text-xs tabular-nums text-muted-foreground'>
                              {count} {copy.items}
                            </span>
                          </div>
                          <div className='mt-3 text-sm font-semibold'>{folder.label}</div>
                          <p className='mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground'>{folder.description}</p>
                        </button>
                      );
                    })}
                  </div>
                )}

                {displayMode === 'list' ? (
                  <div>
                    <div className='grid grid-cols-[minmax(0,1fr)_120px_120px_96px] gap-3 border-b border-border bg-muted/20 px-4 py-2 text-xs font-semibold uppercase text-muted-foreground'>
                      <span>{copy.name}</span>
                      <span className='hidden sm:block'>{copy.status}</span>
                      <span className='hidden md:block'>{copy.type}</span>
                      <span className='text-right'>{copy.date}</span>
                    </div>
                    {filteredItems.map((item) => (
                      <MedicWorklistRow
                        key={item.id}
                        selected={selectedItem?.id === item.id}
                        onClick={() => setSelectedId(item.id)}
                        className='px-4 py-3'
                      >
                        <div className='grid items-center gap-3 sm:grid-cols-[minmax(0,1fr)_120px] md:grid-cols-[minmax(0,1fr)_120px_120px_96px]'>
                          <div className='flex min-w-0 items-center gap-3'>
                            <span className='rounded-md border border-border bg-background p-2 text-muted-foreground'>
                              <FileText className='size-4' />
                            </span>
                            <div className='min-w-0'>
                              <p className='line-clamp-1 text-sm font-semibold'>{item.title}</p>
                              <p className='mt-1 line-clamp-1 text-xs text-muted-foreground'>
                                {item.fileName || item.subtitle || item.sourceKey || '-'}
                              </p>
                            </div>
                          </div>
                          <div className='hidden sm:block'>
                            <MedicStatusBadge variant={item.statusVariant ?? 'outline'}>{item.statusLabel}</MedicStatusBadge>
                          </div>
                          <div className='hidden md:block text-sm text-muted-foreground'>{item.typeLabel}</div>
                          <div className='text-right text-xs text-muted-foreground'>
                            {formatClinicalDate(item.timestamp ?? item.createdAt)}
                          </div>
                        </div>
                      </MedicWorklistRow>
                    ))}
                  </div>
                ) : (
                  <div className='grid gap-3 p-3 sm:grid-cols-2 xl:grid-cols-3'>
                    {filteredItems.map((item) => (
                      <button
                        key={item.id}
                        type='button'
                        className={cn(
                          'rounded-lg border border-border bg-card p-3 text-left transition-colors hover:bg-muted/35',
                          selectedItem?.id === item.id && 'ring-2 ring-primary/30'
                        )}
                        onClick={() => setSelectedId(item.id)}
                      >
                        <div className='flex aspect-[4/3] items-center justify-center rounded-md border border-dashed border-border bg-muted/30'>
                          <FileText className='size-8 text-muted-foreground' />
                        </div>
                        <div className='mt-3 flex items-start justify-between gap-2'>
                          <div className='min-w-0'>
                            <p className='line-clamp-1 text-sm font-semibold'>{item.title}</p>
                            <p className='mt-1 line-clamp-1 text-xs text-muted-foreground'>{item.fileName || item.sourceKey || '-'}</p>
                          </div>
                          <ExternalLink className='size-4 shrink-0 text-muted-foreground' />
                        </div>
                        <div className='mt-3 flex flex-wrap gap-2'>
                          <Badge variant='secondary'>{item.typeLabel}</Badge>
                          <MedicStatusBadge variant={item.statusVariant ?? 'outline'}>{item.statusLabel}</MedicStatusBadge>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>

          <aside className='min-w-0 bg-muted/10'>
            {selectedItem ? (
              <div className='flex h-full flex-col'>
                <div className='border-b border-border p-4'>
                  <div className='flex items-center gap-2 text-xs font-semibold uppercase text-muted-foreground'>
                    <Columns3 className='size-3.5' />
                    {previewTitle}
                  </div>
                  <h2 className='mt-2 text-lg font-semibold tracking-normal'>{selectedItem.title}</h2>
                  <div className='mt-3 flex flex-wrap gap-2'>
                    <Badge variant='secondary'>{selectedItem.typeLabel}</Badge>
                    <MedicStatusBadge variant={selectedItem.statusVariant ?? 'outline'}>{selectedItem.statusLabel}</MedicStatusBadge>
                  </div>
                </div>

                <div className='space-y-4 p-4'>
                  <div className='rounded-lg border border-border bg-card p-4'>
                    <div className='mb-3 flex aspect-[4/3] items-center justify-center rounded-md border border-dashed border-border bg-muted/35'>
                      <div className='text-center text-sm text-muted-foreground'>
                        <FileText className='mx-auto mb-2 size-8' />
                        {copy.securePreview}
                      </div>
                    </div>
                    <p className='text-sm text-muted-foreground'>{selectedItem.description || copy.noDescription}</p>
                  </div>

                  <div className='grid gap-3 text-sm'>
                    <div>
                      <div className='text-xs font-semibold uppercase text-muted-foreground'>{copy.fileDetails}</div>
                      <div className='mt-2 grid gap-2 rounded-md border border-border bg-card p-3 text-xs'>
                        <div className='flex justify-between gap-3'>
                          <span className='text-muted-foreground'>{copy.name}</span>
                          <span className='min-w-0 truncate text-right'>{selectedItem.fileName || selectedItem.title}</span>
                        </div>
                        <div className='flex justify-between gap-3'>
                          <span className='text-muted-foreground'>{copy.contentType}</span>
                          <span className='min-w-0 truncate text-right'>{selectedItem.contentType || selectedItem.fileExtension || '-'}</span>
                        </div>
                        <div className='flex justify-between gap-3'>
                          <span className='text-muted-foreground'>{copy.size}</span>
                          <span className='text-right'>{selectedItem.sizeLabel || '-'}</span>
                        </div>
                      </div>
                    </div>
                    <div>
                      <div className='text-xs font-semibold uppercase text-muted-foreground'>{copy.sourceKey}</div>
                      <div className='mt-1 break-all rounded-md border border-border bg-card p-2 font-mono text-xs'>
                        {selectedItem.sourceKey || '-'}
                      </div>
                    </div>
                    <div className='grid grid-cols-2 gap-3'>
                      <div>
                        <div className='text-xs font-semibold uppercase text-muted-foreground'>{copy.documentDate}</div>
                        <div className='mt-1'>{formatClinicalDate(selectedItem.timestamp)}</div>
                      </div>
                      <div>
                        <div className='text-xs font-semibold uppercase text-muted-foreground'>{copy.added}</div>
                        <div className='mt-1'>{formatClinicalDate(selectedItem.createdAt)}</div>
                      </div>
                    </div>
                  </div>

                  {previewActions && <div className='grid gap-2'>{previewActions(selectedItem)}</div>}
                </div>
              </div>
            ) : (
              <div className='flex h-full min-h-64 items-center justify-center p-8 text-center text-sm text-muted-foreground'>
                {copy.selectItem}
              </div>
            )}
          </aside>
        </div>
      </MedicPanel>
    </div>
  );
};
