import { userInitials } from '@/lib/userDisplay';
import { UserPresenceDot } from '@/components/users/UserPresenceBadge';

export type UserAvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const sizeClasses: Record<UserAvatarSize, string> = {
  xs: 'h-8 w-8 text-[10px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-10 w-10 text-xs',
  lg: 'h-11 w-11 text-sm',
  xl: 'h-14 w-14 text-lg',
};

interface UserAvatarProps {
  name: string;
  avatarUrl?: string | null;
  size?: UserAvatarSize;
  shape?: 'circle' | 'rounded';
  className?: string;
  presenceStatus?: string | null;
  showPresence?: boolean;
}

export default function UserAvatar({
  name,
  avatarUrl,
  size = 'md',
  shape = 'circle',
  className = '',
  presenceStatus,
  showPresence = false,
}: UserAvatarProps) {
  const shapeClass = shape === 'circle' ? 'rounded-full' : 'rounded-xl';
  const sizeClass = sizeClasses[size];
  const sharedClass = `${sizeClass} ${shapeClass} shrink-0 border border-blue-200 dark:border-blue-400/30`;

  return (
    <div className={`relative inline-flex ${className}`}>
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={name}
          className={`${sharedClass} object-cover bg-[var(--color-surface-muted)]`}
        />
      ) : (
        <div
          className={`${sharedClass} flex items-center justify-center bg-gradient-to-br from-blue-500 to-blue-700 font-bold text-white shadow-sm`}
          aria-hidden={!name}
        >
          {userInitials(name)}
        </div>
      )}

      {showPresence && presenceStatus ? (
        <span className='absolute -bottom-0.5 -right-0.5'>
          <UserPresenceDot status={presenceStatus} />
        </span>
      ) : null}
    </div>
  );
}
