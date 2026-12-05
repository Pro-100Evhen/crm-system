import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Skeleton,
  SkeletonFiltersRow,
  SkeletonModalForm,
  SkeletonNotesGrid,
  SkeletonPanelMetrics,
  SkeletonProfileMetrics,
  SkeletonTableBody,
  SkeletonWidgetList,
} from '@/components/ui/SkeletonBlocks';
import {
  header,
  page,
  skBorderSubtle,
  skCard,
  skLine,
  skMutedSurface,
  skPage,
} from '@/styles/theme';

export type SkeletonLayoutVariant =
  | 'admin-shell'
  | 'admin-dashboard'
  | 'admin-sidebar'
  | 'admin-header'
  | 'teacher-dashboard'
  | 'teacher-schedule'
  | 'schedule-calendar'
  | 'workload-panel'
  | 'teachers-list'
  | 'admin-table'
  | 'admin-notes'
  | 'dashboard-widget-list'
  | 'admin-panel'
  | 'modal-form'
  | 'admin-profile'
  | 'not-found';

const ADMIN_SIDEBAR_SECTIONS = [
  { items: 1 },
  { items: 2 },
  { items: 3 },
  { items: 2 },
  { items: 2 },
];
const DASHBOARD_BAR_HEIGHTS = [38, 62, 48, 72, 55, 68, 44];

function KpiCardSkeleton() {
  return (
    <div className={`p-4 rounded-xl border ${skMutedSurface} text-left`}>
      <div className='flex justify-between items-start mb-3'>
        <Skeleton className='h-9 w-9 rounded-lg' />
        <Skeleton className='h-5 w-14 rounded-full' />
      </div>
      <Skeleton className='h-3 w-24 mb-2' />
      <Skeleton className='h-7 w-16' />
    </div>
  );
}

function AdminShellLayout() {
  return (
    <div className={`min-h-screen w-full flex ${page}`}>
      <aside
        className={`hidden md:flex w-64 shrink-0 ${skCard} border-r shadow-sm flex-col overflow-hidden`}
      >
        <AdminSidebarLayout />
      </aside>
      <div className='flex-1 flex flex-col min-w-0 min-h-screen'>
        <header className={`${header} px-4 sm:px-6 py-3 shrink-0`}>
          <AdminHeaderLayout />
        </header>
        <main className='flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8'>
          <div className='max-w-7xl mx-auto w-full'>
            <AdminDashboardLayout />
          </div>
        </main>
      </div>
    </div>
  );
}

function AdminDashboardLayout() {
  return (
    <div className='w-full space-y-6 min-h-[36rem]'>
      <div className='flex justify-end'>
        <Skeleton className='h-10 w-52 rounded-lg' />
      </div>
      <div className='grid grid-cols-2 sm:grid-cols-4 gap-4 items-stretch'>
        <KpiCardSkeleton />
        <KpiCardSkeleton />
        <KpiCardSkeleton />
        <KpiCardSkeleton />
      </div>
      <div
        className={`rounded-xl ${skCard} p-6 sm:p-8 shadow-sm dark:shadow-slate-950/30 min-h-[22rem] overflow-hidden`}
      >
        <div className='flex items-center justify-between mb-10'>
          <div className='flex items-center gap-3'>
            <Skeleton className='h-8 w-1 rounded-full' />
            <Skeleton className='h-6 w-28' />
            <Skeleton className='h-5 w-5 rounded-full' />
          </div>
          <Skeleton className='h-9 w-32 rounded-full' />
        </div>
        <div className='relative h-64 pl-8'>
          <div className={`absolute left-0 top-0 bottom-10 w-px ${skLine}`} />
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className={`absolute left-0 right-0 border-t border-dashed ${skLine}`}
              style={{ bottom: `${10 + i * 20}%` }}
            />
          ))}
          <div className='flex items-end justify-between gap-2 sm:gap-4 h-[calc(100%-2.5rem)]'>
            {DASHBOARD_BAR_HEIGHTS.map((h, i) => (
              <div key={i} className='flex-1 flex flex-col items-center h-full justify-end'>
                <Skeleton
                  className='w-full max-w-[52px] rounded-t-xl'
                  style={{ height: `${h}%` }}
                />
                <Skeleton className='h-3 w-10 mt-3 rounded' />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className='grid gap-4 sm:grid-cols-3'>
        <Skeleton className='h-28 rounded-xl' />
        <Skeleton className='h-28 rounded-xl' />
        <Skeleton className='h-28 rounded-xl' />
      </div>
      <div className='grid gap-4 xl:grid-cols-3'>
        <Skeleton className='h-72 rounded-xl' />
        <Skeleton className='h-72 rounded-xl' />
        <Skeleton className='h-72 rounded-xl' />
      </div>
      <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
        <Skeleton className='h-28 rounded-xl' />
        <Skeleton className='h-28 rounded-xl' />
        <Skeleton className='h-28 rounded-xl' />
        <Skeleton className='h-28 rounded-xl' />
      </div>
    </div>
  );
}

function AdminSidebarLayout() {
  return (
    <div className='flex flex-col h-full p-4'>
      <div className={`flex items-center gap-3 pb-4 mb-2 border-b ${skBorderSubtle}`}>
        <Skeleton className='h-9 w-9 rounded-lg shrink-0' />
        <div className='flex-1 space-y-2'>
          <Skeleton className='h-4 w-20' />
          <Skeleton className='h-3 w-28' />
        </div>
      </div>
      <div className='flex-1 space-y-5 py-2'>
        {ADMIN_SIDEBAR_SECTIONS.map((section, si) => (
          <div key={si}>
            <Skeleton className='h-3 w-16 mb-2 ml-1' />
            <div className='space-y-1'>
              {Array.from({ length: section.items }).map((_, ii) => (
                <div key={ii} className='flex items-center gap-3 px-3 py-2.5'>
                  <Skeleton className='h-4 w-4 rounded shrink-0' />
                  <Skeleton className='h-4 flex-1 max-w-[120px]' />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className={`pt-3 border-t ${skBorderSubtle}`}>
        <div className='flex items-center gap-3 px-3 py-2.5'>
          <Skeleton className='h-4 w-4 rounded shrink-0' />
          <Skeleton className='h-4 w-16' />
        </div>
      </div>
    </div>
  );
}

function AdminHeaderLayout() {
  return (
    <div className='flex w-full flex-col gap-3'>
      <Skeleton className='h-3 w-48 max-w-full' />
      <div className='flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between'>
        <Skeleton className='h-7 w-40 max-w-full' />
        <div className='flex flex-wrap items-center gap-2'>
          <Skeleton className='h-9 w-28 rounded-lg' />
          <Skeleton className='h-9 w-9 rounded-lg' />
          <Skeleton className='h-9 w-9 rounded-lg' />
          <Skeleton className='h-9 w-16 rounded-lg' />
          <Skeleton className='h-9 w-9 rounded-lg' />
          <Skeleton className='h-9 w-9 rounded-full' />
        </div>
      </div>
    </div>
  );
}

function TeacherDashboardLayout() {
  return (
    <div className='space-y-8 min-h-[32rem]'>
      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
        <div className='space-y-2'>
          <Skeleton className='h-4 w-24' />
          <Skeleton className='h-8 w-52' />
          <Skeleton className='h-4 w-64' />
        </div>
        <Skeleton className='h-10 w-44 rounded-lg' />
      </div>
      <div className='grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-8'>
        <div className='space-y-3'>
          <div className='flex items-center justify-between mb-2'>
            <Skeleton className='h-4 w-20' />
            <Skeleton className='h-5 w-8 rounded-md' />
          </div>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className={`rounded-xl ${skCard} p-5 space-y-3`}>
              <Skeleton className='h-5 w-40' />
              <div className='flex gap-4'>
                <Skeleton className='h-3 w-16' />
                <Skeleton className='h-3 w-20' />
              </div>
            </div>
          ))}
        </div>
        <div className={`rounded-xl ${skCard} p-6 min-h-[380px]`}>
          <div className='flex items-center justify-between mb-8'>
            <Skeleton className='h-7 w-48' />
            <Skeleton className='h-8 w-36 rounded-lg' />
          </div>
          <div className={`space-y-0 border ${skBorderSubtle} rounded-lg overflow-hidden`}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className={`flex items-center gap-4 p-4 border-b ${skBorderSubtle} last:border-0`}
              >
                <Skeleton className='h-9 w-9 rounded-lg shrink-0' />
                <div className='flex-1 space-y-2'>
                  <Skeleton className='h-4 w-40' />
                  <Skeleton className='h-3 w-52' />
                </div>
                <Skeleton className='h-6 w-8' />
                <Skeleton className='h-9 w-9 rounded-lg' />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function TeacherScheduleLayout() {
  return (
    <div className='space-y-10 min-h-[28rem]'>
      <div className='space-y-3 mb-10'>
        <Skeleton className='h-4 w-28' />
        <Skeleton className='h-8 w-56' />
      </div>
      <div className={`rounded-xl ${skCard} p-6 space-y-4`}>
        <Skeleton className='h-5 w-40' />
        <div className='grid gap-4 md:grid-cols-3'>
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className='h-36 rounded-lg' />
          ))}
        </div>
      </div>
      <div>
        <Skeleton className='h-4 w-36 mb-6' />
        {Array.from({ length: 2 }).map((_, section) => (
          <section key={section} className='mb-8'>
            <Skeleton className='h-4 w-32 mb-4' />
            <div className={`relative border-l-2 ${skLine} ml-3 pl-8 space-y-4`}>
              {Array.from({ length: 3 }).map((_, row) => (
                <div key={row} className={`relative rounded-xl ${skCard} p-5 min-h-[88px]`}>
                  <span className='absolute -left-[2.45rem] top-6 w-3 h-3 rounded-full skeleton-shimmer' />
                  <Skeleton className='h-5 w-48 mb-2' />
                  <Skeleton className='h-4 w-36' />
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

function ScheduleCalendarLayout() {
  return (
    <div className={`schedule-calendar-wrap rounded-xl ${skCard} p-4 min-h-[560px]`}>
      <div className='flex flex-wrap gap-2 mb-4'>
        <Skeleton className='h-9 w-24' />
        <Skeleton className='h-9 w-20' />
        <Skeleton className='h-9 w-20' />
        <Skeleton className='h-9 flex-1 min-w-[120px]' />
      </div>
      <div className='grid grid-cols-7 gap-2 mb-3'>
        {Array.from({ length: 7 }).map((_, i) => (
          <Skeleton key={i} className='h-6' />
        ))}
      </div>
      <div className='space-y-2'>
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className='flex gap-2'>
            <Skeleton className='h-12 w-14 shrink-0' />
            <Skeleton className='h-12 flex-1' />
          </div>
        ))}
      </div>
    </div>
  );
}

function WorkloadPanelLayout() {
  return (
    <div className='space-y-3'>
      <div className='grid grid-cols-2 gap-3'>
        <Skeleton className='h-20 rounded-lg' />
        <Skeleton className='h-20 rounded-lg' />
      </div>
      <Skeleton className='h-[220px] w-full rounded-lg' />
    </div>
  );
}

function TeachersListLayout() {
  return (
    <div className='space-y-4'>
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className={`rounded-xl ${skCard} p-6 flex items-center gap-5`}>
          <Skeleton className='h-14 w-14 rounded-xl shrink-0' />
          <div className='flex-1 space-y-2'>
            <Skeleton className='h-5 w-40' />
            <Skeleton className='h-3 w-24' />
          </div>
          <Skeleton className='h-8 w-8 rounded-full shrink-0' />
        </div>
      ))}
    </div>
  );
}

function NotFoundLayout() {
  return (
    <div className={`min-h-screen ${skPage} flex items-center justify-center px-4 font-sans`}>
      <div className='w-full max-w-lg'>
        <div
          className={`${skCard} rounded-xl shadow-sm dark:shadow-slate-950/30 p-8 md:p-10 space-y-6`}
        >
          <div className='flex flex-col items-center text-center'>
            <Skeleton className='h-20 w-28 rounded-xl mb-6' />
            <Skeleton className='h-7 w-56 mb-3' />
            <Skeleton className='h-4 w-full max-w-xs' />
            <Skeleton className='h-4 w-40 mt-2' />
          </div>
          <Skeleton className='h-10 w-full rounded-lg' />
          <div className='flex flex-col sm:flex-row gap-3'>
            <Skeleton className='h-11 flex-1 rounded-lg' />
            <Skeleton className='h-11 flex-1 rounded-lg' />
          </div>
        </div>
      </div>
    </div>
  );
}

function AdminTableLayout() {
  return (
    <div className={`overflow-hidden rounded-xl border ${skCard}`}>
      <SkeletonTableBody rows={8} />
    </div>
  );
}

function AdminNotesLayout() {
  return (
    <div className='space-y-4'>
      <SkeletonFiltersRow />
      <SkeletonNotesGrid cards={6} />
    </div>
  );
}

function DashboardWidgetListLayout() {
  return <SkeletonWidgetList rows={4} />;
}

function AdminPanelLayout() {
  return <SkeletonPanelMetrics />;
}

function ModalFormLayout() {
  return <SkeletonModalForm rows={5} />;
}

function AdminProfileLayout() {
  return (
    <div className='space-y-4'>
      <SkeletonProfileMetrics />
      <div className='grid gap-4 lg:grid-cols-2'>
        <Skeleton className='h-48 rounded-xl' />
        <Skeleton className='h-48 rounded-xl' />
      </div>
      <Skeleton className='h-40 rounded-xl' />
    </div>
  );
}

const LAYOUTS: Record<SkeletonLayoutVariant, () => ReactNode> = {
  'admin-shell': AdminShellLayout,
  'admin-dashboard': AdminDashboardLayout,
  'admin-sidebar': AdminSidebarLayout,
  'admin-header': AdminHeaderLayout,
  'teacher-dashboard': TeacherDashboardLayout,
  'teacher-schedule': TeacherScheduleLayout,
  'schedule-calendar': ScheduleCalendarLayout,
  'workload-panel': WorkloadPanelLayout,
  'teachers-list': TeachersListLayout,
  'admin-table': AdminTableLayout,
  'admin-notes': AdminNotesLayout,
  'dashboard-widget-list': DashboardWidgetListLayout,
  'admin-panel': AdminPanelLayout,
  'modal-form': ModalFormLayout,
  'admin-profile': AdminProfileLayout,
  'not-found': NotFoundLayout,
};

const ARIA_LABEL_KEYS: Record<SkeletonLayoutVariant, string> = {
  'admin-shell': 'Skeleton.adminShell',
  'admin-dashboard': 'Skeleton.adminDashboard',
  'admin-sidebar': 'Skeleton.adminSidebar',
  'admin-header': 'Skeleton.adminHeader',
  'teacher-dashboard': 'Skeleton.teacherDashboard',
  'teacher-schedule': 'Skeleton.teacherSchedule',
  'schedule-calendar': 'Skeleton.scheduleCalendar',
  'workload-panel': 'Skeleton.workloadPanel',
  'teachers-list': 'Skeleton.teachersList',
  'admin-table': 'Skeleton.adminTable',
  'admin-notes': 'Skeleton.adminNotes',
  'dashboard-widget-list': 'Skeleton.dashboardWidgetList',
  'admin-panel': 'Skeleton.adminPanel',
  'modal-form': 'Skeleton.modalForm',
  'admin-profile': 'Skeleton.adminProfile',
  'not-found': 'Skeleton.notFound',
};

const HIDDEN_VARIANTS = new Set<SkeletonLayoutVariant>(['admin-sidebar', 'admin-header']);

interface SkeletonLayoutProps {
  variant: SkeletonLayoutVariant;
  className?: string;
}

/** Універсальні skeleton-макети для сторінок і блоків. */
export function SkeletonLayout({ variant, className }: SkeletonLayoutProps) {
  const { t } = useTranslation();
  const Layout = LAYOUTS[variant];
  const hidden = HIDDEN_VARIANTS.has(variant);

  return (
    <div
      className={className}
      aria-busy={hidden ? undefined : true}
      aria-hidden={hidden ? true : undefined}
      aria-label={hidden ? undefined : t(ARIA_LABEL_KEYS[variant])}
    >
      <Layout />
    </div>
  );
}
