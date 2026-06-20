import { Profile } from '@repo/database';
import { Avatar, AvatarFallback, AvatarImage } from '@repo/ui/components/avatar';
import { cn } from '@repo/ui/lib/utils';

export const ProfileAvatar = ({ profile, size = 'md' }: { profile: Profile; size?: 'sm' | 'md' | 'lg' | 'xl' }) => {
  return (
    <Avatar
      className={cn(
        'rounded-lg',
        size === 'sm' && 'h-6 w-6',
        size === 'md' && 'h-8 w-8',
        size === 'lg' && 'h-10 w-10',
        size === 'xl' && 'h-20 w-20'
      )}
    >
      <AvatarImage
        className='object-contain'
        src={profile.imagePath ?? undefined}
        alt={`${profile.firstName} ${profile.lastName}`}
      />

      <AvatarFallback className='rounded-lg text-white bg-secondary'>
        {profile.firstName.charAt(0)}
        {profile.lastName.charAt(0)}
      </AvatarFallback>
    </Avatar>
  );
};
