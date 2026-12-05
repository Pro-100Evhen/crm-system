import type { User } from '@/types/auth';
import UserAvatar from '@/components/users/UserAvatar';
import { userCanViewPresence } from '@/lib/userPresence';
import { muted, textPrimary } from '@/styles/theme';

interface UserProfileBadgeProps {
  user: User;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showEmail?: boolean;
  showRoles?: boolean;
  className?: string;
}

export default function UserProfileBadge({
  user,
  size = 'lg',
  showEmail = true,
  showRoles = false,
  className = '',
}: UserProfileBadgeProps) {
  const roles = user.roles?.map((role) => role.name) ?? [];
  const showPresence = userCanViewPresence(user);

  return (
    <div className={`flex min-w-0 items-center gap-4 ${className}`}>
      <UserAvatar
        name={user.name}
        avatarUrl={user.avatar_url}
        size={size}
        shape={size === 'xl' ? 'rounded' : 'circle'}
        presenceStatus={user.presence_status}
        showPresence={showPresence}
      />
      <div className='min-w-0'>
        <p className={`truncate font-semibold ${textPrimary}`}>{user.name}</p>
        {showEmail ? <p className={`truncate text-sm ${muted}`}>{user.email}</p> : null}
        {showRoles && roles.length > 0 ? (
          <div className='mt-2 flex flex-wrap gap-2'>
            {roles.map((role) => (
              <span
                key={role}
                className='rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium capitalize text-blue-700 dark:border-blue-400/40 dark:bg-blue-500/15 dark:text-blue-300'
              >
                {role}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
