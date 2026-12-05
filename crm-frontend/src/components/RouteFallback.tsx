import { useLocation } from 'react-router-dom';
import AppShellSkeleton from '@/components/ui/AppShellSkeleton';
import TopProgressBar from '@/components/ui/TopProgressBar';
import { SkeletonLayout } from '@/components/ui/Skeleton';
import { motionPageEnter } from '@/styles/motion';
import { skPage } from '@/styles/theme';

/** Skeleton під час lazy-load секцій admin / teacher (перехід з головної). */
export default function RouteFallback() {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith('/admin');
  const isTeacher = pathname.startsWith('/teacher');

  if (isAdmin) {
    return (
      <>
        <TopProgressBar visible complete={false} fixed />
        <div className={motionPageEnter}>
          <SkeletonLayout variant='admin-shell' />
        </div>
      </>
    );
  }

  if (isTeacher) {
    const variant =
      pathname.startsWith('/teacher/groups') ||
      pathname.startsWith('/teacher/settings') ||
      pathname.startsWith('/teacher/notes')
        ? 'teacher-dashboard'
        : 'teacher-schedule';
    return (
      <>
        <TopProgressBar visible complete={false} fixed />
        <div className={`${motionPageEnter} min-h-screen ${skPage}`}>
          <SkeletonLayout variant={variant} className='max-w-6xl mx-auto px-4 py-8' />
        </div>
      </>
    );
  }

  return <AppShellSkeleton />;
}
