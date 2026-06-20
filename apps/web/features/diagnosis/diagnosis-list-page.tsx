'use client';

import { codingSystemOptions } from './diagnosis-form';
import { useDeleteDiagnosis } from './use-delete-diagnosis';
import { useDiagnoses } from './use-diagnonsis';
import { DeleteConfirmationDialog } from '@/components/delete-confirmation-dialog';
import { useI18n } from '@/locales/client';
import { DocumentTextIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/solid';
import { PlusIcon } from '@heroicons/react/24/solid';
import type { Diagnosis } from '@repo/database/schema';
import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { DataTable } from '@repo/ui/components/data-table';
import { H3 } from '@repo/ui/components/typography';
import { ColumnDef } from '@tanstack/react-table';
import { format } from 'date-fns';
import Link from 'next/link';
import { useState } from 'react';

export const DiagnosisListPage = () => {
  const t = useI18n();
  const diagnosesQuery = useDiagnoses();
  const deleteDiagnosisMutation = useDeleteDiagnosis();
  const [deleteTarget, setDeleteTarget] = useState<Diagnosis | null>(null);

  const columns: ColumnDef<Diagnosis>[] = [
    {
      header: t('diagnosis.list.columns.code'),
      accessorKey: 'code',
      cell: ({ row }) => {
        return (
          <div className='flex items-center gap-2'>
            <DocumentTextIcon className='h-4 w-4 text-secondary' />
            <span className='font-mono font-medium'>{row.original.code}</span>
          </div>
        );
      }
    },
    {
      header: t('diagnosis.list.columns.name'),
      accessorKey: 'name',
      cell: ({ row }) => {
        return <span className='font-medium'>{row.original.name}</span>;
      }
    },
    {
      header: t('diagnosis.list.columns.actions'),
      accessorKey: 'actions',
      cell: ({ row }) => {
        return (
          <div className='flex gap-2'>
            <Link href={`/admin/diagnosis/${row.original.id || ''}`}>
              <Button
                variant='secondary'
                size='sm'
                disabled={!row.original.id}
                aria-label={t('diagnosis.list.actions.edit')}
              >
                <PencilIcon className='h-4 w-4' />
                <span className='hidden xl:block'>{t('diagnosis.list.actions.edit')}</span>
              </Button>
            </Link>
            <Button
              variant='outline'
              size='sm'
              disabled={!row.original.id}
              aria-label={t('diagnosis.list.actions.delete')}
              onClick={() => setDeleteTarget(row.original)}
            >
              <TrashIcon className='h-4 w-4 text-red-500' />
              <span className='hidden xl:block'>{t('diagnosis.list.actions.delete')}</span>
            </Button>
          </div>
        );
      }
    }
  ];

  return (
    <>
      <div className='flex justify-center flex-col md:flex-row md:justify-between items-center flex-wrap gap-4 mb-8'>
        <H3>{t('diagnosis.title')}</H3>
        <Link href='/admin/diagnosis/create'>
          <Button variant='default'>
            <PlusIcon className='h-4 w-4' />
            {t('diagnosis.addButton')}
          </Button>
        </Link>
      </div>

      <DataTable
        columns={columns}
        data={
          diagnosesQuery.data?.sort(
            (a, b) => new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime()
          ) || []
        }
        isLoading={diagnosesQuery.isFetching}
        filters={[
          {
            key: 'code',
            type: 'text',
            label: t('diagnosis.list.filters.code')
          },
          {
            key: 'name',
            type: 'text',
            label: t('diagnosis.list.filters.name')
          }
        ]}
      />
      <DeleteConfirmationDialog
        open={Boolean(deleteTarget)}
        title={t('diagnosis.confirmDelete')}
        description='This removes the diagnosis from the global catalog. Existing patient records should be reviewed before deleting shared clinical references.'
        confirmLabel={t('diagnosis.list.actions.delete')}
        isPending={deleteDiagnosisMutation.isPending}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget?.id) return;
          deleteDiagnosisMutation.mutate({ id: deleteTarget.id });
          setDeleteTarget(null);
        }}
      />
    </>
  );
};
