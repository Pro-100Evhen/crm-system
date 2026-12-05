import { Camera, Loader2, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import UserAvatar from '@/components/users/UserAvatar';
import type { useProfileSettings } from '@/features/admin/hooks/useProfileSettings';
import { userCanViewPresence } from '@/lib/userPresence';
import type { User } from '@/types/auth';
import { btnSecondary, muted, textPrimary } from '@/styles/theme';

type SettingsAvatarUploadProps = {
  user: User;
  avatar: ReturnType<typeof useProfileSettings>['avatar'];
  avatarInputRef: ReturnType<typeof useProfileSettings>['avatarInputRef'];
};

export default function SettingsAvatarUpload({
  user,
  avatar,
  avatarInputRef,
}: SettingsAvatarUploadProps) {
  const { t } = useTranslation();

  return (
    <div className='flex flex-col gap-4 border-b border-[var(--color-border-subtle)] pb-6 sm:flex-row sm:items-center'>
      <div className='relative shrink-0'>
        <UserAvatar
          name={user.name}
          avatarUrl={user.avatar_url}
          size='xl'
          shape='rounded'
          presenceStatus={user.presence_status}
          showPresence={userCanViewPresence(user)}
        />

        {avatar.loading ? (
          <div className='absolute inset-0 flex items-center justify-center rounded-2xl bg-black/40'>
            <Loader2 size={24} className='animate-spin text-white' />
          </div>
        ) : null}
      </div>

      <div className='min-w-0 flex-1 space-y-2'>
        <div>
          <p className={`text-base font-semibold ${textPrimary}`}>{user.name}</p>
          <p className={`text-sm ${muted}`}>{user.email}</p>
        </div>

        <div className='flex flex-wrap gap-2'>
          <button
            type='button'
            className={`${btnSecondary} text-xs`}
            disabled={avatar.loading}
            onClick={avatar.openPicker}
          >
            <Camera size={14} />
            {t('Settings.avatarUpload')}
          </button>
          {user.avatar_url ? (
            <button
              type='button'
              className={`${btnSecondary} text-xs text-red-600 dark:text-red-400`}
              disabled={avatar.loading}
              onClick={() => void avatar.onRemove()}
            >
              <Trash2 size={14} />
              {t('Settings.avatarRemove')}
            </button>
          ) : null}
        </div>

        <p className={`text-xs ${muted}`}>{t('Settings.avatarHint')}</p>
      </div>

      <input
        ref={avatarInputRef}
        type='file'
        accept='image/jpeg,image/png,image/webp'
        className='hidden'
        onChange={(event) => {
          const file = event.target.files?.[0] ?? null;
          void avatar.onSelected(file);
          event.target.value = '';
        }}
      />
    </div>
  );
}
