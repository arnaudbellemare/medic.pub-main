'use client';

import { useCurrentUser } from '../auth/use-current-user';
import { useCurrentUsersByCurrentProfile } from '../user/use-get-users-by-current-profile';
import { UserAvatar } from '../user/user-avatar';
import { useClinicRoleOptions } from './use-clinic-role-options';
import { useCurrentMember } from './use-current-member';
import { useDeleteMember } from './use-delete-member';
import { useMembers } from './use-members';
import { useRelationTypeOptions } from './use-relation-type-options';
import { DeleteConfirmationDialog } from '@/components/delete-confirmation-dialog';
import { useI18n } from '@/locales/client';
import { PencilIcon, TrashIcon } from '@heroicons/react/24/solid';
import { PlusIcon } from '@heroicons/react/24/solid';
import type { Member, User } from '@repo/database/schema';
import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { DataTable } from '@repo/ui/components/data-table';
import { H3 } from '@repo/ui/components/typography';
import { ColumnDef } from '@tanstack/react-table';
import { format } from 'date-fns';
import Link from 'next/link';
import { useState } from 'react';

export const MemberListPage = () => {
  const t = useI18n();
  const membersQuery = useMembers();
  const deleteMemberMutation = useDeleteMember();
  const currentUsersByCurrentProfile = useCurrentUsersByCurrentProfile();
  const currentUserQuery = useCurrentUser();
  const currentMemberQuery = useCurrentMember();
  const relationTypeOptions = useRelationTypeOptions();
  const clinicRoleOptions = useClinicRoleOptions();
  const [deleteTarget, setDeleteTarget] = useState<Member | null>(null);

  const columns: ColumnDef<Member>[] = [
    {
      header: t('member.list.columns.user'),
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
      header: t('member.list.columns.relation'),
      accessorKey: 'relationType',
      cell: ({ row }) => {
        const relationType = row.original.relationType;
        const label = relationTypeOptions.find((option) => option.value === relationType)?.label || '';

        return <Badge className='px-2 py-1 text-xs'>{label}</Badge>;
      }
    },
    {
      header: t('member.list.columns.clinicRole'),
      accessorKey: 'clinicRole',
      cell: ({ row }) => {
        const clinicRole = row.original.clinicRole;
        const label = clinicRoleOptions.find((option) => option.value === clinicRole)?.label || '';

        return <Badge variant='outline'>{label}</Badge>;
      }
    },
    {
      header: t('member.list.columns.addedOn'),
      accessorKey: 'createdAt',
      cell: ({ row }) => {
        if (!row.original.createdAt) {
          return <span>-</span>;
        }
        return <span>{format(new Date(row.original.createdAt), 'dd/MM/yyyy')}</span>;
      }
    },
    {
      header: t('member.list.columns.actions'),
      accessorKey: 'actions',
      cell: ({ row }) => {
        const isCurrentUser = row.original.userId === currentUserQuery.data?.id;

        if (
          isCurrentUser ||
          currentMemberQuery.data?.memberAccessLevel !== 'WRITE' ||
          row.original.relationType === 'OWNER'
        ) {
          return <span>-</span>;
        }

        return (
          <div className='flex gap-2'>
            <Link href={`/members/${row.original.id || ''}`}>
              <Button
                variant='secondary'
                size='sm'
                disabled={!row.original.id}
                aria-label={t('member.list.actions.edit')}
              >
                <PencilIcon className='h-4 w-4' />
                <span className='hidden xl:block'>{t('member.list.actions.edit')}</span>
              </Button>
            </Link>

            <Button
              variant='outline'
              size='sm'
              disabled={!row.original.id}
              aria-label={t('member.list.actions.delete')}
              onClick={() => setDeleteTarget(row.original)}
            >
              <TrashIcon className='h-4 w-4 text-red-500' />
              <span className='hidden xl:block'>{t('member.list.actions.delete')}</span>
            </Button>
          </div>
        );
      }
    }
  ];

  return (
    <>
      <div className='flex justify-center flex-col md:flex-row md:justify-between items-center flex-wrap gap-4 mb-8'>
        <H3>{t('member.title')}</H3>
        {currentMemberQuery.data?.memberAccessLevel === 'WRITE' && (
          <Link href='/members/create'>
            <Button variant='default'>
              <PlusIcon className='h-4 w-4' />
              {t('member.addButton')}
            </Button>
          </Link>
        )}
      </div>

      <DataTable
        columns={columns}
        data={
          membersQuery.data?.sort(
            (a: Member, b: Member) => new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime()
          ) || []
        }
        isLoading={membersQuery.isFetching || currentUsersByCurrentProfile.isFetching}
        filters={[
          {
            key: 'relationType',
            type: 'select',
            label: t('member.list.filters.relation'),
            options: relationTypeOptions
          },
          {
            key: 'clinicRole',
            type: 'select',
            label: t('member.list.filters.clinicRole'),
            options: clinicRoleOptions
          },
          {
            key: 'userId',
            type: 'select',
            label: t('member.list.filters.user'),
            options:
              currentUsersByCurrentProfile.data?.map((user) => ({
                label: user.name,
                value: user.id
              })) || []
          },
          {
            key: 'createdAt',
            type: 'date',
            label: t('member.list.filters.createdAt')
          }
        ]}
      />
      <DeleteConfirmationDialog
        open={Boolean(deleteTarget)}
        title={t('member.list.confirmDelete')}
        description='This removes the member from the current profile. Confirm only if this person should no longer have profile access.'
        confirmLabel={t('member.list.actions.delete')}
        isPending={deleteMemberMutation.isPending}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget?.id) return;
          deleteMemberMutation.mutate({ id: deleteTarget.id });
          setDeleteTarget(null);
        }}
      />
    </>
  );
};
