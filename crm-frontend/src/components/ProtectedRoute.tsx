import React from 'react';
import { useAuth } from '@/context/AuthContext';
import { Navigate, Outlet } from 'react-router-dom';
import AppShellSkeleton from '@/components/ui/AppShellSkeleton';
import { userCanAccessSystem } from '@/types/auth';

interface ProtectedRouteProps {
  requiredRoles?: string[];
  requireActiveAccount?: boolean;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  requiredRoles,
  requireActiveAccount = false,
}) => {
  const { isAuthenticated, user, isLoading } = useAuth();

  if (isLoading) {
    return <AppShellSkeleton />;
  }

  if (!isAuthenticated) {
    return <Navigate to='/login' replace />;
  }

  if (requireActiveAccount && user && !userCanAccessSystem(user)) {
    return <Navigate to='/' replace />;
  }

  if (requiredRoles && user) {
    const hasRequiredRole = requiredRoles.some((role) => user.roles.some((r) => r.name === role));

    if (!hasRequiredRole) {
      return <Navigate to='/' replace />;
    }
  }

  return <Outlet />;
};

export default ProtectedRoute;
