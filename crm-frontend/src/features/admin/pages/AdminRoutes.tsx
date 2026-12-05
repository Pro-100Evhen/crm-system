import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { NestedRouteTransition } from '@/components/RouteTransition';
import RouteFallback from '@/components/RouteFallback';
import { ADMIN_ROUTES } from '@/features/admin/config/adminConstants';
import ManagerAdminGuard, {
  AdminIndexRedirect,
} from '@/features/admin/components/ManagerAdminGuard';
import type { LoadingShellState } from '@/hooks/useFirstVisitSkeleton';
import DashboardPage from '@/features/admin/pages/DashboardPage';
import TeachersPage from '@/features/admin/pages/TeachersPage';
import SchedulePage from '@/features/admin/pages/SchedulePage';
import ActivityLogsPage from '@/features/admin/pages/ActivityLogsPage';
import AdminNotesPage from '@/features/admin/pages/AdminNotesPage';
import SettingsPage from '@/features/admin/pages/SettingsPage';
import GroupsPage from '@/features/admin/pages/GroupsPage';
import StudentProfilePage from '@/features/admin/pages/StudentProfilePage';
import CoursesPage from '@/features/admin/pages/CoursesPage.tsx';
import AdministrationPage from './AdministrationPage';

const TeamDirectoryPage = lazy(() => import('@/features/team/pages/TeamDirectoryPage'));
const ProfitPage = lazy(() => import('@/features/admin/pages/ProfitPage'));
const AttendancePage = lazy(() => import('@/features/admin/pages/AttendancePage'));

function AdminNotFoundRoute() {
  const location = useLocation();
  const requestedPath = `${location.pathname}${location.search}${location.hash}`;

  return <Navigate to='/404' replace state={{ from: requestedPath }} />;
}

interface AdminRoutesProps {
  dashboardShell: LoadingShellState;
}

export default function AdminRoutes({ dashboardShell }: AdminRoutesProps) {
  return (
    <NestedRouteTransition instantPaths={[ADMIN_ROUTES.logs, ADMIN_ROUTES.notes]}>
      <Routes>
        <Route element={<ManagerAdminGuard />}>
          <Route index element={<AdminIndexRedirect />} />
          <Route path='dashboard' element={<DashboardPage shell={dashboardShell} />} />
          <Route path='teachers' element={<TeachersPage />} />
          <Route path='groups/:groupId/students/:studentId' element={<StudentProfilePage />} />
          <Route path='groups' element={<GroupsPage />} />
          <Route path='students/*' element={<Navigate to='/admin/groups' replace />} />
          <Route path='settings' element={<SettingsPage />} />
          <Route path='logs' element={<ActivityLogsPage />} />
          <Route path='notes' element={<AdminNotesPage />} />
          <Route path='schedule' element={<SchedulePage />} />
          <Route path='courses' element={<CoursesPage />} />
          <Route path='administration/*' element={<AdministrationPage />} />
          <Route
            path='registration-requests'
            element={<Navigate to={ADMIN_ROUTES.registrationRequests} replace />}
          />
          <Route
            path='team'
            element={
              <Suspense fallback={<RouteFallback />}>
                <TeamDirectoryPage embedded />
              </Suspense>
            }
          />
          <Route
            path='profit'
            element={
              <Suspense fallback={<RouteFallback />}>
                <ProfitPage />
              </Suspense>
            }
          />
          <Route
            path='attendance'
            element={
              <Suspense fallback={<RouteFallback />}>
                <AttendancePage />
              </Suspense>
            }
          />
          <Route path='*' element={<AdminNotFoundRoute />} />
        </Route>
      </Routes>
    </NestedRouteTransition>
  );
}
