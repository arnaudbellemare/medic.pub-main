'use client';

import { useCurrentUsersByCurrentProfile } from '../user/use-get-users-by-current-profile';
import { UserAvatar } from '../user/user-avatar';
import { useHistories } from './use-histories';
import { useHistoryActionOptions } from './use-history-action-options';
import { useHistoryRessourceTypeOptions } from './use-history-ressource-type-options';
import { useI18n } from '@/locales/client';
import { EyeIcon } from '@heroicons/react/24/outline';
import type { History, User } from '@repo/database/schema';
import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { DataTable } from '@repo/ui/components/data-table';
import { H3 } from '@repo/ui/components/typography';
import { ColumnDef } from '@tanstack/react-table';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import Link from 'next/link';

export const HistoryListPage = () => {
  const t = useI18n();
  const historiesQuery = useHistories();
  const currentUsersByCurrentProfile = useCurrentUsersByCurrentProfile();
  const actionOptions = useHistoryActionOptions();
  const resourceTypeOptions = useHistoryRessourceTypeOptions();

  const columns: ColumnDef<History>[] = [
    {
      header: t('history.columns.user'),
      accessorKey: 'userId',
      cell: ({ row }) => {
        const userId = row.original.userId;
        const user = currentUsersByCurrentProfile.data?.find((u) => u.id === userId);

        if (!user) {
          return <span>-</span>;
        }
        return (
          <div className='flex items-center gap-2'>
            <UserAvatar user={user as unknown as User} />
            <span className='text-sm'>{user.name}</span>
          </div>
        );
      }
    },
    {
      header: t('history.columns.action'),
      accessorKey: 'action',
      cell: ({ row }) => {
        const action = row.original.action;
        const variant =
          action === 'CREATE'
            ? 'default'
            : action === 'UPDATE'
              ? 'secondary'
              : action === 'DELETE'
                ? 'destructive'
                : 'outline';

        const actionOption = actionOptions.find((option) => option.value === action);
        return <Badge variant={variant}>{actionOption?.label || action}</Badge>;
      }
    },
    {
      header: t('history.columns.resourceType'),
      accessorKey: 'resourceType',
      cell: ({ row }) => {
        const resourceType = row.original.resourceType;
        const resourceTypeOption = resourceTypeOptions.find((option) => option.value === resourceType);
        return <Badge variant='outline'>{resourceTypeOption?.label || resourceType}</Badge>;
      }
    },
    {
      header: t('history.columns.status'),
      accessorKey: 'success',
      cell: ({ row }) => {
        const success = row.original.success;
        return (
          <Badge variant={success ? 'default' : 'destructive'}>
            {success ? t('history.status.success') : t('history.status.failure')}
          </Badge>
        );
      }
    },
    {
      header: t('history.columns.dateTime'),
      accessorKey: 'timestamp',
      cell: ({ row }) => {
        if (!row.original.timestamp) {
          return <span>-</span>;
        }
        return (
          <div className='text-sm'>
            <div>{format(new Date(row.original.timestamp), 'dd/MM/yyyy')}</div>
            <div className='text-muted-foreground'>{format(new Date(row.original.timestamp), 'HH:mm:ss')}</div>
          </div>
        );
      }
    },
    {
      header: t('history.columns.actions'),
      accessorKey: 'resourceId',
      cell: ({ row }) => {
        let link = '/';
        const resourceType = row.original.resourceType;
        const resourceId = row.original.resourceId;
        if (resourceType === 'PROFILE') {
          link = `/settings`;
        }
        if (resourceType === 'DOCUMENT') {
          link = `/documents/${resourceId}`;
        }
        if (resourceType === 'DIAGNOSIS') {
          link = `/medical-data/diagnosis/${resourceId}`;
        }
        if (resourceType === 'APPOINTMENT') {
          link = `/medical-data/appointments/${resourceId}`;
        }
        if (resourceType === 'DOCTOR') {
          link = `/medical-data/doctors/${resourceId}`;
        }
        if (resourceType === 'WEARABLE_CONNECTION' || resourceType === 'WEARABLE_METRIC') {
          link = `/portal/wearables`;
        }

        return (
          <Link href={link}>
            <Button variant='secondary' size='sm'>
              <EyeIcon className='w-4 h-4' />
              {t('history.viewResource')}
            </Button>
          </Link>
        );
      }
    }
  ];

  return (
    <>
      <div className='flex justify-center flex-col md:flex-row md:justify-between items-center flex-wrap gap-4 mb-8'>
        <H3>{t('history.title')}</H3>
      </div>

      <DataTable
        columns={columns as any}
        data={
          historiesQuery.data?.sort(
            (a, b) => new Date(b.timestamp || '').getTime() - new Date(a.timestamp || '').getTime()
          ) || []
        }
        isLoading={historiesQuery.isFetching || currentUsersByCurrentProfile.isFetching}
        filters={[
          {
            key: 'userId',
            type: 'select',
            label: t('history.filters.user'),
            options: currentUsersByCurrentProfile.data?.map((user) => ({ value: user.id, label: user.name })) || []
          },
          {
            key: 'action',
            type: 'select',
            label: t('history.filters.action'),
            options: actionOptions
          },
          {
            key: 'resourceType',
            type: 'select',
            label: t('history.filters.resourceType'),
            options: resourceTypeOptions
          },
          {
            key: 'success',
            type: 'select',
            label: t('history.filters.status'),
            options: [
              { value: 'true', label: t('history.status.success') },
              { value: 'false', label: t('history.status.failure') }
            ]
          },
          {
            key: 'timestamp',
            type: 'date',
            label: t('history.filters.date')
          }
        ]}
      />
    </>
  );
};
