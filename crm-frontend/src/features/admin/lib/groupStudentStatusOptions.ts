import type { SelectOption } from '@/components/ui/Select';
import type { TFunction } from 'i18next';

export function groupStudentStatusOptions(t: TFunction): SelectOption<string>[] {
  return [
    { value: 'active', label: t('GroupsTab.management.studentStatusActive') },
    { value: 'trial', label: t('GroupsTab.management.studentStatusTrial') },
    { value: 'inactive', label: t('GroupsTab.management.studentStatusInactive') },
  ];
}
