import { Navigate, Route, Routes } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { NestedRouteTransition } from '@/components/RouteTransition';
import { TEACHER_ROUTES } from '@/features/teacher/config/teacherConstants';
import TeacherSectionStub from '@/features/teacher/components/TeacherSectionStub';
import SettingsPage from '@/features/admin/pages/SettingsPage';
import Teacher from '@/features/teacher/pages/Teacher';
import TeacherSchedulePage from '@/features/teacher/pages/TeacherSchedulePage';

export default function TeacherRoutes() {
  const { t } = useTranslation();

  return (
    <NestedRouteTransition>
      <Routes>
        <Route index element={<TeacherSchedulePage />} />
        <Route path='groups' element={<Teacher />} />
        <Route path='schedule' element={<TeacherSchedulePage />} />
        <Route path='settings' element={<SettingsPage />} />
        <Route path='notes' element={<TeacherSectionStub name={t('TeacherLayout.notes')} />} />
        <Route path='*' element={<Navigate to={TEACHER_ROUTES.root} replace />} />
      </Routes>
    </NestedRouteTransition>
  );
}
