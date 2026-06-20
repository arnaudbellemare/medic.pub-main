'use client';

import { useCurrentProfile } from './use-current-profile';
import { ProfileForm } from '@/features/profile/profile-form';
import { useDeleteProfile } from '@/features/profile/use-delete-profile';
import { useProfileById } from '@/features/profile/use-profile-by-id';
import { useUpdateProfile } from '@/features/profile/use-update-profile';
import { orpc } from '@/lib/orpc';
import { useI18n } from '@/locales/client';
import { Button } from '@repo/ui/components/button';
import { Card } from '@repo/ui/components/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@repo/ui/components/dialog';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { H2, P } from '@repo/ui/components/typography';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

export const UpdateCurrentProfilePage = () => {
  const t = useI18n();
  const currentProfileQuery = useCurrentProfile();
  const updateProfileMutation = useUpdateProfile();
  const deleteProfileMutation = useDeleteProfile();
  const queryClient = useQueryClient();
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deleteHoldProgress, setDeleteHoldProgress] = useState(0);
  const holdTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const holdStartedAtRef = useRef<number | null>(null);
  const holdDurationMs = 3000;

  const clearDeleteHold = () => {
    if (holdTimeoutRef.current) {
      clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }

    if (holdIntervalRef.current) {
      clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }

    holdStartedAtRef.current = null;
  };

  const cancelDeleteHold = () => {
    clearDeleteHold();
    setDeleteHoldProgress(0);
  };

  const startDeleteHold = () => {
    if (deleteProfileMutation.isPending || isDeleteDialogOpen || holdStartedAtRef.current) {
      return;
    }

    holdStartedAtRef.current = Date.now();
    setDeleteHoldProgress(0);

    holdIntervalRef.current = setInterval(() => {
      if (!holdStartedAtRef.current) return;
      const elapsed = Date.now() - holdStartedAtRef.current;
      setDeleteHoldProgress(Math.min(100, (elapsed / holdDurationMs) * 100));
    }, 30);

    holdTimeoutRef.current = setTimeout(() => {
      clearDeleteHold();
      setDeleteHoldProgress(100);
      setIsDeleteDialogOpen(true);
      window.setTimeout(() => setDeleteHoldProgress(0), 250);
    }, holdDurationMs);
  };

  useEffect(() => () => clearDeleteHold(), []);

  if (currentProfileQuery.isFetching || !currentProfileQuery.data) {
    return (
      <div className='flex h-full items-center justify-center'>
        <LoadingSpinner />
      </div>
    );
  }

  if (!currentProfileQuery.data) {
    return <div>{t('profile.notFound')}</div>;
  }

  const handleDeleteProfile = async () => {
    await deleteProfileMutation.mutateAsync({ id: currentProfileQuery.data.id });
    setIsDeleteDialogOpen(false);
  };

  return (
    <>
      <H2 className='mb-0 text-3xl font-bold text-gray-800'>{t('profile.updateCurrentTitle')}</H2>
      <Card className='p-6 shadow-none mt-5'>
        <ProfileForm
          profile={currentProfileQuery.data}
          onSubmit={async (values) => {
            await updateProfileMutation.mutateAsync({ ...values, id: currentProfileQuery.data.id });
            await queryClient.invalidateQueries(orpc.profile.getCurrentProfile.queryOptions());
            await queryClient.invalidateQueries(orpc.profile.getAll.queryOptions());
          }}
        />
      </Card>
      <H2 className='mb-0 mt-12 text-2xl font-semibold tracking-tight text-foreground'>{t('profile.dangerZone.title')}</H2>
      <Card className='mt-5 space-y-5 border-destructive/20 bg-card p-8 shadow-none'>
        <div className='max-w-3xl space-y-2'>
          <P className='text-pretty text-muted-foreground'>{t('profile.dangerZone.description')}</P>
          <p className='text-sm text-muted-foreground'>{t('profile.dangerZone.holdInstruction')}</p>
        </div>
        <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <button
            type='button'
            className='relative flex h-12 w-full max-w-[360px] select-none items-center justify-center overflow-hidden rounded-lg bg-destructive px-6 text-sm font-semibold text-destructive-foreground shadow-sm transition-transform active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60'
            disabled={deleteProfileMutation.isPending}
            aria-label={t('profile.dangerZone.holdInstruction')}
            aria-describedby='delete-profile-hold-help'
            onPointerDown={startDeleteHold}
            onPointerUp={cancelDeleteHold}
            onPointerCancel={cancelDeleteHold}
            onPointerLeave={cancelDeleteHold}
            onKeyDown={(event) => {
              if (event.key === ' ' || event.key === 'Enter') {
                event.preventDefault();
                startDeleteHold();
              }
            }}
            onKeyUp={(event) => {
              if (event.key === ' ' || event.key === 'Enter') {
                event.preventDefault();
                cancelDeleteHold();
              }
            }}
          >
            <span
              aria-hidden='true'
              className='absolute inset-y-0 left-0 bg-foreground transition-[width] duration-75 ease-linear'
              style={{ width: `${deleteHoldProgress}%` }}
            />
            <span className='relative z-10'>
              {t('profile.dangerZone.deleteButton')}
            </span>
          </button>
          <p id='delete-profile-hold-help' className='text-xs text-muted-foreground'>
            {deleteHoldProgress > 0
              ? `${Math.min(100, Math.round(deleteHoldProgress))}%`
              : t('profile.dangerZone.holdInstruction')}
          </p>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t('profile.dangerZone.confirmTitle')}</DialogTitle>
              <DialogDescription>{t('profile.dangerZone.confirmDescription')}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant='outline'
                onClick={() => setIsDeleteDialogOpen(false)}
                disabled={deleteProfileMutation.isPending}
              >
                {t('profile.dangerZone.cancelButton')}
              </Button>
              <Button variant='destructive' onClick={handleDeleteProfile} disabled={deleteProfileMutation.isPending}>
                {deleteProfileMutation.isPending
                  ? t('profile.dangerZone.deleting')
                  : t('profile.dangerZone.deleteForever')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </Card>
    </>
  );
};
