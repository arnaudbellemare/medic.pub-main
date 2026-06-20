'use client';

import { useCreateStockItem } from '../stock/use-create-stock-item';
import { useCreateStockMovement } from '../stock/use-create-stock-movement';
import { useStockItems } from '../stock/use-stock-items';
import { useStockMovements } from '../stock/use-stock-movements';
import { useCurrentMember } from '../member/use-current-member';
import {
  MedicDisclosure,
  MedicExpandableToolbar,
  MedicMetric,
  MedicPanel,
  MedicStatusBadge,
  MedicWorklistRow
} from '@/components/medic-design-system';
import type { StockItem } from '@repo/database/schema';
import { Badge, BadgeProps } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { Input } from '@repo/ui/components/input';
import { Label } from '@repo/ui/components/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/components/select';
import { Textarea } from '@repo/ui/components/textarea';
import { H2 } from '@repo/ui/components/typography';
import { cn } from '@repo/ui/lib/utils';
import { format } from 'date-fns';
import {
  AlertTriangle,
  Archive,
  ArrowDownToLine,
  ArrowUpFromLine,
  CalendarClock,
  ClipboardList,
  PackageCheck,
  PackagePlus,
  PackageSearch,
  Pill,
  RotateCcw,
  Search,
  Warehouse
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useMemo, useState } from 'react';

type StockCategory = 'PHARMACY' | 'CONSUMABLE' | 'STERILIZATION' | 'LAB' | 'RADIOLOGY' | 'GENERAL';
type MovementType = 'RECEIVE' | 'DISPENSE' | 'ADJUST' | 'TRANSFER' | 'EXPIRE' | 'RESERVE';
type StockView = 'ALL' | 'REORDER' | 'EXPIRY' | StockCategory;
type BadgeVariant = BadgeProps['variant'];

const categoryOptions: { value: StockCategory; label: string }[] = [
  { value: 'PHARMACY', label: 'Pharmacy' },
  { value: 'CONSUMABLE', label: 'Consumables' },
  { value: 'STERILIZATION', label: 'Sterilization' },
  { value: 'LAB', label: 'Lab' },
  { value: 'RADIOLOGY', label: 'Radiology' },
  { value: 'GENERAL', label: 'General' }
];

const movementOptions: { value: MovementType; label: string; detail: string; icon: LucideIcon }[] = [
  { value: 'RECEIVE', label: 'Receive', detail: 'Add stock', icon: ArrowDownToLine },
  { value: 'DISPENSE', label: 'Dispense', detail: 'Used for care', icon: ArrowUpFromLine },
  { value: 'RESERVE', label: 'Reserve', detail: 'Set aside', icon: ClipboardList },
  { value: 'EXPIRE', label: 'Expire', detail: 'Remove expired', icon: CalendarClock },
  { value: 'ADJUST', label: 'Adjust', detail: 'Correct count', icon: RotateCcw },
  { value: 'TRANSFER', label: 'Transfer', detail: 'Move location', icon: Archive }
];

const categoryLabel = (category: StockCategory | string) =>
  categoryOptions.find((option) => option.value === category)?.label ?? category;

const movementLabel = (type: MovementType | string) =>
  movementOptions.find((option) => option.value === type)?.label ?? type;

const daysUntil = (date?: string | null) => {
  if (!date) return Number.POSITIVE_INFINITY;
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return Number.POSITIVE_INFINITY;
  return Math.ceil((parsedDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
};

const formatDateOnly = (date?: string | null) => {
  if (!date) return '-';
  const datePart = date.split('T')[0];

  if (datePart && /^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
    const parsedDate = new Date(`${datePart}T12:00:00`);
    return Number.isNaN(parsedDate.getTime()) ? '-' : format(parsedDate, 'dd/MM/yyyy');
  }

  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime()) ? '-' : format(parsedDate, 'dd/MM/yyyy');
};

const itemStatus = (item: StockItem): { label: string; variant: BadgeVariant; priority: number } => {
  if (item.quantityOnHand <= item.reorderPoint) {
    return { label: 'Reorder now', variant: 'yellow', priority: 3 };
  }

  if (daysUntil(item.expiryDate) <= 30) {
    return { label: 'Expires soon', variant: 'yellow', priority: 2 };
  }

  if (daysUntil(item.expiryDate) <= 90) {
    return { label: 'Check expiry', variant: 'outline', priority: 1 };
  }

  return { label: 'Ready', variant: 'green', priority: 0 };
};

const stockRatio = (item: StockItem) => {
  const target = Math.max(item.reorderPoint * 2, item.quantityOnHand, 1);
  return Math.min(100, Math.round((item.quantityOnHand / target) * 100));
};

export const StockPharmacyPage = () => {
  const itemsQuery = useStockItems();
  const movementsQuery = useStockMovements();
  const currentMemberQuery = useCurrentMember();
  const createItem = useCreateStockItem();
  const createMovement = useCreateStockMovement();

  const [query, setQuery] = useState('');
  const [selectedView, setSelectedView] = useState<StockView>('ALL');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [itemForm, setItemForm] = useState({
    name: '',
    sku: '',
    category: 'PHARMACY' as StockCategory,
    location: 'Pharmacy',
    quantityOnHand: '0',
    reorderPoint: '10',
    unit: 'unit',
    expiryDate: '',
    supplier: '',
    notes: ''
  });
  const [movementForm, setMovementForm] = useState({
    itemId: '',
    type: 'RECEIVE' as MovementType,
    quantity: '1',
    reason: '',
    reference: ''
  });

  const items = itemsQuery.data ?? [];
  const movements = movementsQuery.data ?? [];
  const currentRole = currentMemberQuery.data?.clinicRole;
  const canWriteStock = currentRole ? ['ADMIN', 'STOCK_MANAGER', 'TECHNICIAN'].includes(currentRole) : false;

  const lowStock = items.filter((item) => item.quantityOnHand <= item.reorderPoint);
  const expiringSoon = items.filter((item) => daysUntil(item.expiryDate) <= 90);
  const pharmacyItems = items.filter((item) => item.category === 'PHARMACY');

  const filteredItems = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return items
      .filter((item) => {
        const matchesView =
          selectedView === 'ALL' ||
          (selectedView === 'REORDER' && item.quantityOnHand <= item.reorderPoint) ||
          (selectedView === 'EXPIRY' && daysUntil(item.expiryDate) <= 90) ||
          item.category === selectedView;
        const matchesQuery =
          normalizedQuery.length === 0 ||
          [item.name, item.sku, item.location, item.supplier, item.notes].some((value) =>
            value?.toLowerCase().includes(normalizedQuery)
          );

        return matchesView && matchesQuery;
      })
      .sort((a, b) => itemStatus(b).priority - itemStatus(a).priority || a.name.localeCompare(b.name));
  }, [items, query, selectedView]);

  const selectedItem = filteredItems.find((item) => item.id === selectedItemId) ?? filteredItems[0] ?? items[0];
  const recentMovements = movements.slice(0, 8);
  const selectedMovements = selectedItem
    ? movements.filter((movement) => movement.itemId === selectedItem.id).slice(0, 4)
    : [];

  const viewOptions: { value: StockView; label: string; count: number; icon: LucideIcon }[] = [
    { value: 'ALL', label: 'All inventory', count: items.length, icon: Warehouse },
    { value: 'REORDER', label: 'Needs reorder', count: lowStock.length, icon: AlertTriangle },
    { value: 'EXPIRY', label: 'Expiry checks', count: expiringSoon.length, icon: CalendarClock },
    ...categoryOptions.map((category) => ({
      value: category.value,
      label: category.label,
      count: items.filter((item) => item.category === category.value).length,
      icon: category.value === 'PHARMACY' ? Pill : PackageSearch
    }))
  ];

  const chooseItemForAction = (item: StockItem, type: MovementType = movementForm.type) => {
    setSelectedItemId(item.id);
    setMovementForm((current) => ({ ...current, itemId: item.id, type }));
  };

  const submitItem = async () => {
    await createItem.mutateAsync({
      ...itemForm,
      quantityOnHand: Number(itemForm.quantityOnHand),
      reorderPoint: Number(itemForm.reorderPoint),
      expiryDate: itemForm.expiryDate ? new Date(itemForm.expiryDate).toISOString() : null
    });
    setItemForm({ ...itemForm, name: '', sku: '', quantityOnHand: '0', notes: '' });
  };

  const submitMovement = async () => {
    const itemId = movementForm.itemId || selectedItem?.id;
    if (!itemId) return;

    await createMovement.mutateAsync({
      ...movementForm,
      itemId,
      quantity: Number(movementForm.quantity),
      reference: movementForm.reference || undefined
    });
    setMovementForm({ ...movementForm, itemId, quantity: '1', reason: '', reference: '' });
  };

  if (currentRole === 'PATIENT') {
    return (
      <section className='rounded-lg border border-border bg-card p-6 shadow-sm'>
        <div className='max-w-2xl'>
          <div className='text-lg font-semibold'>Stock and pharmacy is reserved for clinic staff</div>
          <p className='mt-2 text-sm text-muted-foreground'>
            Patient, family, and medical assistant users can review shared prescriptions and documents from the patient
            dashboard, but cannot access inventory operations.
          </p>
          <Button asChild className='mt-4'>
            <a href='/portal'>Open patient dashboard</a>
          </Button>
        </div>
      </section>
    );
  }

  return (
    <div className='space-y-5'>
      <div className='flex flex-col gap-3 md:flex-row md:items-center md:justify-between'>
        <div>
          <H2>Stock and pharmacy</H2>
          <p className='mt-2 text-sm text-muted-foreground'>
            {lowStock.length} low stock · {expiringSoon.length} expiry checks · {items.length} active items
          </p>
        </div>
      </div>

      <MedicExpandableToolbar
        title='Inventory controls'
        summary={<span>{viewOptions.find((view) => view.value === selectedView)?.label ?? 'All inventory'}</span>}
        actions={
          <>
            <Button variant='secondary' size='sm' onClick={() => setSelectedView('PHARMACY')}>
              <Pill className='h-4 w-4' />
              Pharmacy
            </Button>
            <Button
              size='sm'
              disabled={!canWriteStock}
              onClick={() => {
                const firstUrgent = lowStock[0] ?? expiringSoon[0] ?? items[0];
                if (firstUrgent) chooseItemForAction(firstUrgent, 'RECEIVE');
              }}
            >
              <PackageCheck className='h-4 w-4' />
              Record stock
            </Button>
          </>
        }
      >
        <div className='grid gap-3 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start'>
          <div>
            <label htmlFor='stock-search' className='text-xs font-semibold uppercase text-muted-foreground'>
              Search
            </label>
            <div className='relative mt-2'>
              <Search aria-hidden='true' className='pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground' />
              <Input
                id='stock-search'
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setSelectedItemId(null);
                }}
                placeholder='Item, SKU, supplier'
                className='pl-9'
              />
            </div>
          </div>
          <MedicDisclosure title='Inventory workflow'>
            Use the left queue to choose the inventory slice, select an item in the worklist, then record receive,
            dispense, reserve, or expiry actions from the detail pane.
          </MedicDisclosure>
        </div>
      </MedicExpandableToolbar>

      <div className='grid gap-3 md:grid-cols-4'>
        <MedicMetric
          icon={AlertTriangle}
          label='Needs reorder'
          value={lowStock.length}
          variant={lowStock.length ? 'yellow' : 'green'}
        />
        <MedicMetric
          icon={CalendarClock}
          label='Expiry checks'
          value={expiringSoon.length}
          variant={expiringSoon.length ? 'yellow' : 'outline'}
        />
        <MedicMetric icon={Pill} label='Pharmacy items' value={pharmacyItems.length} />
        <MedicMetric icon={PackageSearch} label='Total inventory' value={items.length} />
      </div>

      <MedicPanel className='overflow-hidden'>
        <div className='grid min-h-[680px] xl:grid-cols-[230px_minmax(0,1fr)_410px]'>
          <aside className='border-b border-border bg-muted/10 p-3 xl:border-b-0 xl:border-r'>
            <div className='mb-3 px-2 text-xs font-semibold uppercase text-muted-foreground'>Inventory views</div>
            <div className='space-y-1'>
              {viewOptions.map((view) => {
                const Icon = view.icon;
                const active = selectedView === view.value;

                return (
                  <button
                    key={view.value}
                    type='button'
                    aria-pressed={active}
                    className={cn(
                      'flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition-colors',
                      active ? 'bg-card text-foreground shadow-sm ring-1 ring-border' : 'text-muted-foreground hover:bg-card/70'
                    )}
                    onClick={() => {
                      setSelectedView(view.value);
                      setSelectedItemId(null);
                    }}
                  >
                    <span className='flex min-w-0 items-center gap-2'>
                      <Icon className='size-4 shrink-0' />
                      <span className='truncate font-medium'>{view.label}</span>
                    </span>
                    <span className='text-xs tabular-nums'>{view.count}</span>
                  </button>
                );
              })}
            </div>

          </aside>

          <section className='border-b border-border xl:border-b-0 xl:border-r'>
            <div className='flex flex-col gap-2 border-b border-border p-4 md:flex-row md:items-center md:justify-between'>
              <div>
                <div className='font-medium'>Inventory worklist</div>
                <div className='mt-1 text-sm text-muted-foreground'>
                  {selectedView === 'ALL' ? 'All categories' : viewOptions.find((view) => view.value === selectedView)?.label}
                </div>
              </div>
              <Badge variant='outline'>{filteredItems.length} shown</Badge>
            </div>

            {filteredItems.length === 0 ? (
              <div className='p-6 text-sm text-muted-foreground'>
                <div>No matching stock items.</div>
                <div className='mt-4 flex flex-wrap gap-2'>
                  <Button type='button' size='sm' variant='outline' onClick={() => setSelectedView('ALL')}>
                    Show all inventory
                  </Button>
                  {canWriteStock ? (
                    <Button type='button' size='sm' variant='outline' onClick={() => setQuery('')}>
                      Clear search
                    </Button>
                  ) : null}
                </div>
              </div>
            ) : (
              <div>
                {filteredItems.map((item) => (
                  <InventoryRow
                    key={item.id}
                    item={item}
                    selected={selectedItem?.id === item.id}
                    canWriteStock={canWriteStock}
                    onSelect={() => chooseItemForAction(item)}
                    onReceive={() => chooseItemForAction(item, 'RECEIVE')}
                    onDispense={() => chooseItemForAction(item, 'DISPENSE')}
                  />
                ))}
              </div>
            )}
          </section>

          <aside className='bg-muted/10 p-4'>
            {selectedItem ? (
              <div className='space-y-4'>
                <div>
                  <div className='flex items-center gap-2 text-base font-semibold'>
                    <PackageCheck className='size-4' />
                    Stock detail
                  </div>
                  <p className='mt-1 text-sm text-muted-foreground'>Review quantity, expiry, location, and record movement.</p>
                </div>

                <div>
                  <div className='text-lg font-semibold leading-tight text-balance'>{selectedItem.name}</div>
                  <div className='mt-2 flex flex-wrap gap-2'>
                    <Badge variant='secondary'>{categoryLabel(selectedItem.category)}</Badge>
                    <Badge variant={itemStatus(selectedItem).variant}>{itemStatus(selectedItem).label}</Badge>
                  </div>
                </div>

                <div className='rounded-lg border border-border bg-card p-3'>
                  <div className='flex items-center justify-between gap-3 text-sm'>
                    <span className='text-muted-foreground'>On hand</span>
                    <span className='font-semibold tabular-nums'>
                      {selectedItem.quantityOnHand} {selectedItem.unit}
                    </span>
                  </div>
                  <div className='mt-2 h-2 overflow-hidden rounded-full bg-muted'>
                    <div
                      className={itemStatus(selectedItem).priority ? 'h-full bg-amber-500' : 'h-full bg-emerald-500'}
                      style={{ width: `${stockRatio(selectedItem)}%` }}
                    />
                  </div>
                  <div className='mt-2 flex items-center justify-between gap-3 text-xs text-muted-foreground'>
                    <span>Reorder at {selectedItem.reorderPoint}</span>
                    <span>{selectedItem.location}</span>
                  </div>
                </div>

                <div className='grid gap-2 text-sm'>
                  <DetailBlock label='SKU' value={selectedItem.sku || '-'} />
                  <DetailBlock label='Supplier' value={selectedItem.supplier || '-'} />
                  <DetailBlock label='Expiry' value={formatDateOnly(selectedItem.expiryDate)} />
                  <DetailBlock label='Notes' value={selectedItem.notes || '-'} />
                </div>

                {canWriteStock ? (
                  <div className='rounded-lg border border-border bg-card p-3'>
                    <div className='mb-3 flex items-center justify-between gap-3'>
                      <div className='font-medium'>Quick stock action</div>
                      <MedicStatusBadge>{movementLabel(movementForm.type)}</MedicStatusBadge>
                    </div>

                    <div className='grid grid-cols-2 gap-2'>
                      {movementOptions.map((option) => {
                        const Icon = option.icon;
                        const active = movementForm.type === option.value;

                        return (
                          <Button
                            key={option.value}
                            type='button'
                            variant={active ? 'default' : 'outline'}
                            className='h-auto justify-start gap-2 px-3 py-2'
                            onClick={() => setMovementForm({ ...movementForm, itemId: selectedItem.id, type: option.value })}
                          >
                            <Icon className='h-4 w-4 shrink-0' />
                            <span className='min-w-0 text-left'>
                              <span className='block text-sm leading-5'>{option.label}</span>
                              <span className='block text-xs font-normal opacity-75'>{option.detail}</span>
                            </span>
                          </Button>
                        );
                      })}
                    </div>

                    <div className='mt-3 grid gap-3 sm:grid-cols-2'>
                      <div className='space-y-2'>
                        <Label>Quantity</Label>
                        <Input
                          type='number'
                          min='1'
                          value={movementForm.quantity}
                          onChange={(event) => setMovementForm({ ...movementForm, itemId: selectedItem.id, quantity: event.target.value })}
                        />
                      </div>
                      <div className='space-y-2'>
                        <Label>Reference</Label>
                        <Input
                          placeholder='Invoice, act, room'
                          value={movementForm.reference}
                          onChange={(event) => setMovementForm({ ...movementForm, itemId: selectedItem.id, reference: event.target.value })}
                        />
                      </div>
                    </div>

                    <div className='mt-3 space-y-2'>
                      <Label>Reason</Label>
                      <Textarea
                        className='min-h-20'
                        placeholder='Short note for traceability'
                        value={movementForm.reason}
                        onChange={(event) => setMovementForm({ ...movementForm, itemId: selectedItem.id, reason: event.target.value })}
                      />
                    </div>

                    <Button
                      className='mt-3 w-full'
                      disabled={Number(movementForm.quantity) <= 0 || createMovement.isPending}
                      onClick={submitMovement}
                    >
                      Save {movementLabel(movementForm.type).toLowerCase()}
                    </Button>
                  </div>
                ) : (
                  <div className='rounded-lg border border-border bg-card p-3 text-sm text-muted-foreground'>
                    <div className='font-medium text-foreground'>Read-only stock view</div>
                    <p className='mt-1'>
                      Your role can review inventory levels and movement history, but stock changes require an admin,
                      stock manager, or technician.
                    </p>
                  </div>
                )}

                <div className='rounded-lg border border-border bg-card p-3'>
                  <div className='mb-3 font-medium'>Recent item history</div>
                  {selectedMovements.length === 0 ? (
                    <div className='text-sm text-muted-foreground'>No movement history for this item yet.</div>
                  ) : (
                    <div className='space-y-2'>
                      {selectedMovements.map((movement) => (
                        <div key={movement.id} className='flex items-center justify-between gap-3 text-sm'>
                          <div className='min-w-0'>
                            <div className='font-medium'>{movementLabel(movement.type)}</div>
                            <div className='truncate text-muted-foreground'>{movement.reason || movement.reference || 'No note'}</div>
                          </div>
                          <div className='text-right tabular-nums'>
                            <div>{movement.quantity}</div>
                            <div className='text-xs text-muted-foreground'>
                              {movement.occurredAt ? format(new Date(movement.occurredAt), 'dd/MM/yyyy') : '-'}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className='flex h-full items-center justify-center rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground'>
                Select a stock item to inspect details and record a movement.
              </div>
            )}
          </aside>
        </div>
      </MedicPanel>

      <div className='grid gap-4 xl:grid-cols-[minmax(0,1fr)_410px]'>
        <MedicPanel>
          <div className='flex items-center justify-between border-b border-border p-4'>
            <div className='font-medium'>Recent stock history</div>
            <Badge variant='outline'>{movements.length} movements</Badge>
          </div>
          <div>
            {recentMovements.map((movement) => {
              const item = items.find((stockItem) => stockItem.id === movement.itemId);

              return (
                <MedicWorklistRow key={movement.id}>
                  <div className='grid gap-3 text-sm md:grid-cols-[1fr_auto] md:items-center'>
                    <div>
                      <div className='flex flex-wrap items-center gap-2'>
                        <span className='font-medium'>{item?.name ?? movement.itemId}</span>
                        <MedicStatusBadge>{movementLabel(movement.type)}</MedicStatusBadge>
                      </div>
                      <div className='mt-1 text-muted-foreground'>{movement.reason || movement.reference || 'No note'}</div>
                    </div>
                    <div className='text-muted-foreground md:text-right'>
                      <div className='font-medium text-foreground'>
                        {movement.quantity} {item?.unit ?? 'unit'}
                      </div>
                      <div>{movement.occurredAt ? format(new Date(movement.occurredAt), 'dd/MM/yyyy HH:mm') : '-'}</div>
                    </div>
                  </div>
                </MedicWorklistRow>
              );
            })}
            {movements.length === 0 && <div className='p-6 text-sm text-muted-foreground'>No stock history yet.</div>}
          </div>
        </MedicPanel>

        {canWriteStock && (
          <MedicPanel className='p-4'>
            <div className='flex items-center gap-2 text-base font-semibold'>
              <PackagePlus className='h-4 w-4' />
              Add a stock item
            </div>
            <div className='mt-4 space-y-3'>
            <div className='space-y-2'>
              <Label>Name</Label>
              <Input
                placeholder='Medication or supply'
                value={itemForm.name}
                onChange={(event) => setItemForm({ ...itemForm, name: event.target.value })}
              />
            </div>
            <div className='grid gap-3 sm:grid-cols-2'>
              <div className='space-y-2'>
                <Label>Category</Label>
                <Select
                  value={itemForm.category}
                  onValueChange={(value) => setItemForm({ ...itemForm, category: value as StockCategory })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categoryOptions.map((category) => (
                      <SelectItem key={category.value} value={category.value}>
                        {category.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className='space-y-2'>
                <Label>Location</Label>
                <Input
                  value={itemForm.location}
                  onChange={(event) => setItemForm({ ...itemForm, location: event.target.value })}
                />
              </div>
            </div>
            <div className='grid gap-3 sm:grid-cols-3'>
              <div className='space-y-2'>
                <Label>Qty</Label>
                <Input
                  type='number'
                  value={itemForm.quantityOnHand}
                  onChange={(event) => setItemForm({ ...itemForm, quantityOnHand: event.target.value })}
                />
              </div>
              <div className='space-y-2'>
                <Label>Reorder at</Label>
                <Input
                  type='number'
                  value={itemForm.reorderPoint}
                  onChange={(event) => setItemForm({ ...itemForm, reorderPoint: event.target.value })}
                />
              </div>
              <div className='space-y-2'>
                <Label>Unit</Label>
                <Input value={itemForm.unit} onChange={(event) => setItemForm({ ...itemForm, unit: event.target.value })} />
              </div>
            </div>
            <div className='grid gap-3 sm:grid-cols-2'>
              <div className='space-y-2'>
                <Label>Expiry</Label>
                <Input
                  type='date'
                  value={itemForm.expiryDate}
                  onChange={(event) => setItemForm({ ...itemForm, expiryDate: event.target.value })}
                />
              </div>
              <div className='space-y-2'>
                <Label>SKU</Label>
                <Input value={itemForm.sku} onChange={(event) => setItemForm({ ...itemForm, sku: event.target.value })} />
              </div>
            </div>
            <div className='space-y-2'>
              <Label>Supplier</Label>
              <Input value={itemForm.supplier} onChange={(event) => setItemForm({ ...itemForm, supplier: event.target.value })} />
            </div>
            <Button className='w-full' disabled={!itemForm.name.trim() || createItem.isPending} onClick={submitItem}>
              Add item
            </Button>
          </div>
        </MedicPanel>
        )}
      </div>
    </div>
  );
};

const InventoryRow = ({
  item,
  selected,
  canWriteStock,
  onSelect,
  onReceive,
  onDispense
}: {
  item: StockItem;
  selected: boolean;
  canWriteStock: boolean;
  onSelect: () => void;
  onReceive: () => void;
  onDispense: () => void;
}) => {
  const status = itemStatus(item);
  const ratio = stockRatio(item);

  return (
    <MedicWorklistRow selected={selected} className='p-3'>
      <div className='grid gap-3 lg:grid-cols-[minmax(0,1fr)_170px] lg:items-center'>
        <div className='min-w-0'>
          <div className='flex min-w-0 flex-wrap items-center gap-2'>
            <span className='truncate font-medium'>{item.name}</span>
            <MedicStatusBadge>{categoryLabel(item.category)}</MedicStatusBadge>
            <MedicStatusBadge variant={status.variant}>{status.label}</MedicStatusBadge>
          </div>
          <div className='mt-1 grid gap-2 text-sm text-muted-foreground md:grid-cols-3'>
            <span className='truncate'>{item.sku || 'No SKU'}</span>
            <span className='truncate'>{item.location}</span>
            <span>Exp: {formatDateOnly(item.expiryDate)}</span>
          </div>
        </div>

        <div className='space-y-2'>
          <div className='flex items-center justify-between gap-3 text-sm'>
            <span className='font-medium tabular-nums'>
              {item.quantityOnHand} {item.unit}
            </span>
            <span className='text-muted-foreground'>Min {item.reorderPoint}</span>
          </div>
          <div className='h-2 overflow-hidden rounded-full bg-muted'>
            <div
              className={status.priority ? 'h-full bg-amber-500' : 'h-full bg-emerald-500'}
              style={{ width: `${ratio}%` }}
            />
          </div>
          <div className={cn('grid gap-1.5', canWriteStock ? 'grid-cols-2' : 'grid-cols-1')}>
            <Button
              size='sm'
              variant='outline'
              className={cn('h-8 min-w-0 rounded-md px-2 text-xs font-medium', canWriteStock && 'col-span-2')}
              onClick={onSelect}
            >
              Inspect
            </Button>
            {canWriteStock && (
              <>
                <Button
                  size='sm'
                  variant='secondary'
                  className='h-8 min-w-0 rounded-md px-2 text-xs font-medium'
                  onClick={onReceive}
                >
                  Receive
                </Button>
                <Button
                  size='sm'
                  variant='outline'
                  className='h-8 min-w-0 rounded-md px-2 text-xs font-medium'
                  onClick={onDispense}
                >
                  Dispense
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </MedicWorklistRow>
  );
};

const DetailBlock = ({ label, value }: { label: string; value: string }) => (
  <div className='rounded-lg border border-border bg-card p-3'>
    <div className='text-xs font-medium uppercase text-muted-foreground'>{label}</div>
    <div className='mt-1 break-words'>{value}</div>
  </div>
);
