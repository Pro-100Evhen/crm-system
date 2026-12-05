import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import TeacherLayout from '@/features/teacher/layout/TeacherLayout';
import TeacherRoutes from '@/features/teacher/pages/TeacherRoutes';
import { resolveTeacherActiveTab } from '@/features/teacher/config/teacherMenuConfig';
import { useLogout } from '@/hooks/useLogout';

export default function TeacherHub() {
  const handleLogout = useLogout('Teacher');
  const location = useLocation();
  const { t } = useTranslation();

  const activeTab = useMemo(
    () => resolveTeacherActiveTab(location.pathname, t),
    [location.pathname, t],
  );

  return (
    <TeacherLayout activeTab={activeTab} logout={() => void handleLogout()}>
      <TeacherRoutes />
    </TeacherLayout>
  );
}
