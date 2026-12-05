import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { ADMIN_ROUTES } from '@/features/admin/config/adminConstants';
import { isManagerAllowedAdminPath, userIsManagerOnly } from '@/lib/roleAccess';

export function AdminIndexRedirect() {
  const { user } = useAuth();

  if (userIsManagerOnly(user)) {
    return <Navigate to='groups' replace />;
  }

  return <Navigate to='dashboard' replace />;
}

export default function ManagerAdminGuard() {
  const { user } = useAuth();
  const location = useLocation();

  if (userIsManagerOnly(user) && !isManagerAllowedAdminPath(location.pathname)) {
    return <Navigate to={ADMIN_ROUTES.groups} replace />;
  }

  return <Outlet />;
}
