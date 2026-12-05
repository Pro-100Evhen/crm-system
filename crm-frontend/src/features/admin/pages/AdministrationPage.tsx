import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Briefcase, ShieldUser, UserCheck } from 'lucide-react';
import AdministrationComponent from '@/features/admin/components/administartion/AdministrationComponent';
import JobApplicationsPanel from '@/features/admin/components/jobApplications/JobApplicationsPanel';
import RegistrationRequestsPanel from '@/features/admin/components/registrationRequests/RegistrationRequestsPanel';
import VacanciesPanel from '@/features/admin/components/vacancies/VacanciesPanel';
import { ADMIN_ROUTES } from '@/features/admin/config/adminConstants';
import { useJobApplicationsPage } from '@/features/admin/hooks/useJobApplicationsPage';
import { useRegistrationRequestsPage } from '@/features/admin/hooks/useRegistrationRequestsPage';
import { useVacanciesPage } from '@/features/admin/hooks/useVacanciesPage';
import { useUserManagement } from '@/features/admin/hooks/useUserManagement';
import { useJobApplications } from '@/hooks/queries/useJobApplications';
import { useRegistrationRequests } from '@/hooks/queries/useRegistrationRequests';
import { badge } from '@/styles/theme';

function AdministrationTabs() {
  const { t } = useTranslation();
  const { data: applications = [] } = useJobApplications();
  const { data: registrationRequests = [] } = useRegistrationRequests();
  const pendingApplicationsCount = applications.length;
  const pendingRegistrationCount = registrationRequests.length;
  const tabClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
    }`;

  return (
    <nav
      className='flex flex-wrap gap-2 border-b border-slate-200 pb-4 dark:border-slate-700'
      aria-label={t('AdminMenu.administration')}
    >
      <NavLink to={ADMIN_ROUTES.administration} end className={tabClass}>
        <ShieldUser size={16} className='shrink-0' />
        <span className='truncate'>{t('AdminMenu.administration')}</span>
      </NavLink>
      <NavLink to={ADMIN_ROUTES.registrationRequests} className={tabClass}>
        <UserCheck size={16} className='shrink-0' />
        <span className='truncate'>{t('AdminMenu.registrationRequests')}</span>
        {pendingRegistrationCount > 0 ? (
          <span className={`${badge} px-1.5 py-0.5 text-[10px] uppercase tracking-wide`}>
            {pendingRegistrationCount}
          </span>
        ) : null}
      </NavLink>
      <NavLink to={ADMIN_ROUTES.vacancies} className={tabClass}>
        <Briefcase size={16} className='shrink-0' />
        <span className='truncate'>{t('AdminMenu.vacancies')}</span>
      </NavLink>
      <NavLink to={ADMIN_ROUTES.jobApplications} className={tabClass}>
        <UserCheck size={16} className='shrink-0' />
        <span className='truncate'>{t('AdminMenu.jobApplications')}</span>
        {pendingApplicationsCount > 0 ? (
          <span className={`${badge} px-1.5 py-0.5 text-[10px] uppercase tracking-wide`}>
            {pendingApplicationsCount}
          </span>
        ) : null}
      </NavLink>
    </nav>
  );
}

export default function AdministrationPage() {
  const staff = useUserManagement();
  const vacancies = useVacanciesPage();
  const applications = useJobApplicationsPage();
  const registrationRequests = useRegistrationRequestsPage();

  return (
    <div className='min-w-0 space-y-6 pb-10'>
      <AdministrationTabs />
      <Routes>
        <Route index element={<AdministrationComponent {...staff} />} />
        <Route
          path='registration-requests'
          element={<RegistrationRequestsPanel {...registrationRequests} />}
        />
        <Route path='vacancies' element={<VacanciesPanel {...vacancies} />} />
        <Route path='job-applications' element={<JobApplicationsPanel {...applications} />} />
        <Route path='*' element={<Navigate to={ADMIN_ROUTES.administration} replace />} />
      </Routes>
    </div>
  );
}
