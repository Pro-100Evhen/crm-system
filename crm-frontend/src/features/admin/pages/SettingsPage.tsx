import { useTranslation } from 'react-i18next';

import AdminPageHeader from '@/features/admin/components/shared/AdminPageHeader';
import SettingsPasswordSection from '@/features/admin/components/settings/SettingsPasswordSection';
import SettingsProfileSection from '@/features/admin/components/settings/SettingsProfileSection';
import { useProfileSettings } from '@/features/admin/hooks/useProfileSettings';

export default function SettingsPage() {
  const { t } = useTranslation();
  const settings = useProfileSettings();

  if (!settings.user) {
    return null;
  }

  return (
    <div className='mx-auto max-w-6xl space-y-8'>
      <AdminPageHeader title={t('Settings.pageTitle')} subtitle={t('Settings.pageSubtitle')} />

      <div className='grid grid-cols-1 gap-6 xl:grid-cols-5'>
        <div className='xl:col-span-3'>
          <SettingsProfileSection
            user={settings.user}
            isTeacher={settings.isTeacher}
            profile={settings.profile}
            avatar={settings.avatar}
            avatarInputRef={settings.avatarInputRef}
          />
        </div>
        <div className='xl:col-span-2'>
          <SettingsPasswordSection password={settings.password} />
        </div>
      </div>
    </div>
  );
}
