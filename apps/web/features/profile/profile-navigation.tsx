import { useLogOut } from '../auth/use-log-out';
import { ProfileAvatar } from './profile-avatar';
import { useCurrentProfile } from './use-current-profile';
import { useProfiles } from './use-profiles';
import { useSelectProfile } from './use-select-profile';
import { useI18n } from '@/locales/client';
import { Button } from '@repo/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@repo/ui/components/dropdown-menu';
import { useIsMobile } from '@repo/ui/hooks/use-is-mobile';
import { Check, ChevronsUpDown, LogOut, User } from 'lucide-react';
import Link from 'next/link';

export const ProfileNavigation = ({ collapsed = false }: { collapsed?: boolean }) => {
  const t = useI18n();
  const profilesQuery = useProfiles();
  const currentProfileQuery = useCurrentProfile();
  const logOutMutation = useLogOut();
  const isMobile = useIsMobile();
  const profileSelectMutation = useSelectProfile();

  if (!profilesQuery.data || !currentProfileQuery.data || profileSelectMutation.isPending) {
    return null;
  }

  const currentProfile = currentProfileQuery.data;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant='ghost'
          type='button'
          aria-label={collapsed ? `${currentProfile.firstName} ${currentProfile.lastName}` : undefined}
          title={collapsed ? `${currentProfile.firstName} ${currentProfile.lastName}` : undefined}
          className={
            collapsed
              ? 'data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground size-10 px-0'
              : 'data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground w-full px-0'
          }
        >
          <ProfileAvatar profile={currentProfile} />
          {!collapsed ? (
            <>
              <div className='ml-1 grid flex-1 text-left text-sm leading-tight'>
                <span className='truncate font-semibold'>
                  {currentProfile.firstName} {currentProfile.lastName}
                </span>
                <span className='truncate text-xs'>{currentProfile.email}</span>
              </div>
              <ChevronsUpDown className='ml-auto size-4' />
            </>
          ) : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className='w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg'
        side={isMobile ? 'bottom' : 'right'}
        align='end'
        sideOffset={4}
      >
        <DropdownMenuLabel className='p-0 font-normal'>
          {profilesQuery.data.map((profile) => (
            <DropdownMenuItem
              key={profile.id}
              className='w-full cursor-pointer'
              onClick={() => profileSelectMutation.mutate({ id: profile.id })}
            >
              <div className='flex w-full items-center gap-2 px-1 py-1.5 text-left text-sm'>
                <ProfileAvatar profile={profile} />
                <div className='grid flex-1 text-left text-sm leading-tight'>
                  <span className='truncate font-semibold'>
                    {profile.firstName} {profile.lastName}
                  </span>
                  <span className='truncate text-xs'>{profile.email}</span>
                </div>

                {profile.id === currentProfile.id && <Check className='text-primary ml-auto size-4' />}
              </div>
            </DropdownMenuItem>
          ))}
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        <Link href='/profiles'>
          <DropdownMenuItem>
            <User />
            {t('profile.manageProfiles')}
          </DropdownMenuItem>
        </Link>

        <DropdownMenuItem onClick={() => logOutMutation.mutate()}>
          <LogOut />
          {t('profile.logOut')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
