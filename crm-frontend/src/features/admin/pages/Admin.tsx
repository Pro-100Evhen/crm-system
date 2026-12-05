import { useMemo, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ADMIN_ROUTES } from '@/features/admin/config/adminConstants';
import AdminLayout from '@/features/admin/layout/AdminLayout';
import AdminRoutes from '@/features/admin/pages/AdminRoutes';
import { getAdminMenuConfig, resolveAdminActiveTab } from '@/features/admin/config/adminMenuConfig';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/context/AuthContext';
import { userIsManagerOnly } from '@/lib/roleAccess';
import { useAdminStats } from '@/hooks/queries/useAdminStats';
import { useAdminNotesCount } from '@/hooks/queries/useAdminNotesCount';
import { useJobApplications } from '@/hooks/queries/useJobApplications';
import { useFirstVisitSkeleton } from '@/hooks/useFirstVisitSkeleton';
import { useLogout } from '@/hooks/useLogout';
import { createLogger } from '@/lib/logger';

const adminLog = createLogger('Admin');

export default function Admin() {
  const location = useLocation();
  const { t } = useTranslation();
  const { user } = useAuth();
  const handleLogout = useLogout('Admin');
  const managerOnly = userIsManagerOnly(user);

  const { data: jobApplications = [] } = useJobApplications({ enabled: !managerOnly });
  const { data: adminNotesCount = 0 } = useAdminNotesCount();

  const menuConfig = useMemo(
    () => getAdminMenuConfig(t, jobApplications.length, adminNotesCount, managerOnly),
    [t, jobApplications.length, adminNotesCount, managerOnly],
  );
  const { isLoading: statsLoading } = useAdminStats({ enabled: !managerOnly });

  const isDashboardRoute =
    !managerOnly &&
    (location.pathname === ADMIN_ROUTES.dashboard || location.pathname === ADMIN_ROUTES.root);

  const dashboardShell = useFirstVisitSkeleton(
    'admin-dashboard',
    isDashboardRoute && statsLoading,
    'admin',
  );

  const activeTabInfo = useMemo(
    () => resolveAdminActiveTab(location.pathname, t),
    [location.pathname, t],
  );

  useEffect(() => {
    adminLog.debug('route', {
      pathname: location.pathname,
      tab: activeTabInfo.name,
      dashboardLoading: isDashboardRoute && statsLoading,
    });
  }, [location.pathname, activeTabInfo.name, isDashboardRoute, statsLoading]);

  return (
    <AdminLayout
      activeTab={activeTabInfo.name}
      sectionTitle={activeTabInfo.section}
      logout={() => {
        void handleLogout();
      }}
      menuConfig={menuConfig}
      shellSkeleton={isDashboardRoute ? dashboardShell : null}
    >
      <AdminRoutes dashboardShell={dashboardShell} />
    </AdminLayout>
  );
}
