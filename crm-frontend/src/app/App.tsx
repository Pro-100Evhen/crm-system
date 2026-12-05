import type { ReactNode } from 'react';
import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import Login from '@/features/auth/components/Login';
import Register from '@/features/auth/components/Register';
import CareersPage from '@/features/careers/pages/CareersPage';
import VacancyApplyPage from '@/features/careers/pages/VacancyApplyPage';
import Home from '@/features/home/pages/Home';
import ProtectedRoute from '@/components/ProtectedRoute';
import AuthRedirectListener from '@/components/AuthRedirectListener';
import NotFoundPage from '@/components/NotFoundPage';
import { AnimatedRoutes, SectionRouteTransition } from '@/components/RouteTransition';
import RouteFallback from '@/components/RouteFallback';
import { REGISTRATION_ENABLED } from '@/config/env';
import AssistantWidget from '@/features/assistant/components/AssistantWidget';
import StudentPasswordResetGate from '@/features/student/StudentPasswordResetGate';

const Admin = lazy(() => import('@/features/admin/pages/Admin'));
const TeacherHub = lazy(() => import('@/features/teacher/pages/TeacherHub'));
const Student = lazy(() => import('@/features/student/Student'));
const CommunicationHub = lazy(() => import('@/features/communication/pages/CommunicationHub'));
const TeamDirectoryPage = lazy(() => import('@/features/team/pages/TeamDirectoryPage'));

function LazyPage({ children }: { children: ReactNode }) {
  return <Suspense fallback={<RouteFallback />}>{children}</Suspense>;
}

function TeacherLazyPage({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<RouteFallback />}>
      <SectionRouteTransition>{children}</SectionRouteTransition>
    </Suspense>
  );
}

const AppRoutes = () => {
  const { isAuthenticated } = useAuth();

  return (
    <AnimatedRoutes>
      <Route path='/login' element={isAuthenticated ? <Navigate to='/' replace /> : <Login />} />
      {REGISTRATION_ENABLED ? (
        <Route
          path='/register'
          element={isAuthenticated ? <Navigate to='/' replace /> : <Register />}
        />
      ) : (
        <Route path='/register' element={<Navigate to='/login' replace />} />
      )}

      <Route path='/careers' element={<CareersPage />} />
      <Route path='/careers/:vacancyId/apply' element={<VacancyApplyPage />} />

      <Route element={<ProtectedRoute />}>
        <Route path='/' element={<Home />} />
      </Route>

      <Route element={<ProtectedRoute requireActiveAccount />}>
        <Route
          path='/communication/*'
          element={
            <LazyPage>
              <CommunicationHub />
            </LazyPage>
          }
        />
      </Route>

      <Route
        element={
          <ProtectedRoute requiredRoles={['admin', 'teacher', 'manager']} requireActiveAccount />
        }
      >
        <Route
          path='/team'
          element={
            <LazyPage>
              <TeamDirectoryPage />
            </LazyPage>
          }
        />
      </Route>

      <Route element={<ProtectedRoute requiredRoles={['admin', 'manager']} requireActiveAccount />}>
        <Route
          path='/admin/*'
          element={
            <LazyPage>
              <Admin />
            </LazyPage>
          }
        />
      </Route>

      <Route element={<ProtectedRoute requiredRoles={['teacher']} requireActiveAccount />}>
        <Route
          path='/teacher/*'
          element={
            <TeacherLazyPage>
              <TeacherHub />
            </TeacherLazyPage>
          }
        />
      </Route>

      <Route element={<ProtectedRoute requiredRoles={['student']} requireActiveAccount />}>
        <Route
          path='/student/*'
          element={
            <LazyPage>
              <Student />
            </LazyPage>
          }
        />
      </Route>

      <Route path='/404' element={<NotFoundPage />} />
      <Route path='*' element={<NotFoundPage />} />
    </AnimatedRoutes>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <Router>
        <AuthProvider>
          <AuthRedirectListener />
          <AppRoutes />
          <StudentPasswordResetGate />
          <AssistantWidget />
        </AuthProvider>
      </Router>
    </ThemeProvider>
  );
}
