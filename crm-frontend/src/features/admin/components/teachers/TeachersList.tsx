import { useTranslation } from 'react-i18next';

import EmptyState from '@/components/EmptyState';
import TeacherCard from '@/features/admin/components/teachers/TeacherCard';
import type { Teacher } from '@/types/admin';

interface TeachersListProps {
  teachers: Teacher[];
  expandedTeacherId: string | null;
  onToggleTeacher: (teacherId: string) => void;
  onOpenSchedule: (teacherId: string, groupId?: string) => void;
}

export default function TeachersList({
  teachers,
  expandedTeacherId,
  onToggleTeacher,
  onOpenSchedule,
}: TeachersListProps) {
  const { t } = useTranslation();

  if (teachers.length === 0) {
    return (
      <EmptyState
        title={t('TeachersTab.div', 'Викладачів не знайдено')}
        description={t(
          'TeachersTab.emptyDescription',
          'Спробуйте змінити пошук або фільтри, або додайте нового викладача.',
        )}
      />
    );
  }

  return (
    <div className='min-w-0 space-y-4'>
      {teachers.map((teacher) => (
        <TeacherCard
          key={teacher.id}
          teacher={teacher}
          isOpen={expandedTeacherId === teacher.id}
          onToggle={() => onToggleTeacher(teacher.id)}
          onOpenSchedule={onOpenSchedule}
        />
      ))}
    </div>
  );
}
