import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Routes, useLocation } from 'react-router-dom';
import { createLogger } from '@/lib/logger';

const routeLog = createLogger('Route');

function getRouteScope(pathname: string): string {
  if (pathname === '/login') return '/login';
  if (pathname === '/register') return '/register';
  if (pathname.startsWith('/admin')) return '/admin';
  if (pathname.startsWith('/teacher')) return '/teacher';
  if (pathname.startsWith('/communication')) return '/communication';
  if (pathname.startsWith('/team')) return '/team';
  if (pathname === '/404') return '/404';
  return '/';
}

interface AnimatedRoutesProps {
  children: ReactNode;
}

interface RouteFadeProps {
  routeKey: string;
  children: ReactNode;
  variant?: 'page' | 'nested';
  alwaysAnimate?: boolean;
}

function RouteFade({
  routeKey,
  children,
  variant = 'nested',
  alwaysAnimate = false,
}: RouteFadeProps) {
  const hasMounted = useRef(false);
  const [visible, setVisible] = useState(variant === 'nested' && !alwaysAnimate);

  useEffect(() => {
    if (variant === 'nested' && !alwaysAnimate && !hasMounted.current) {
      hasMounted.current = true;
      setVisible(true);
      return;
    }

    hasMounted.current = true;
    setVisible(false);
    let cancelled = false;
    const frame = window.requestAnimationFrame(() => {
      if (!cancelled) {
        setVisible(true);
      }
    });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
    };
  }, [routeKey, variant, alwaysAnimate]);

  return (
    <div
      className={`route-fade route-fade--${variant}${visible ? ' route-fade--visible' : ''}${
        variant === 'nested' ? ' flex min-h-0 flex-1 flex-col' : ''
      }`}
    >
      {children}
    </div>
  );
}

export function AnimatedRoutes({ children }: AnimatedRoutesProps) {
  const location = useLocation();
  const scope = getRouteScope(location.pathname);

  useEffect(() => {
    routeLog.info('route change', { scope, pathname: location.pathname });
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [scope, location.pathname]);

  return (
    <RouteFade routeKey={scope} variant='page'>
      <Routes location={location}>{children}</Routes>
    </RouteFade>
  );
}

interface NestedRouteTransitionProps {
  children: ReactNode;
  /** Paths that render without opacity fade (e.g. admin logs). */
  instantPaths?: readonly string[];
}

export function NestedRouteTransition({ children, instantPaths = [] }: NestedRouteTransitionProps) {
  const location = useLocation();
  const skipAnimation = instantPaths.includes(location.pathname);

  useEffect(() => {
    routeLog.debug('nested route', { pathname: location.pathname, skipAnimation });
  }, [location.pathname, skipAnimation]);

  if (skipAnimation) {
    return <>{children}</>;
  }

  return (
    <RouteFade routeKey={location.pathname} variant='nested'>
      {children}
    </RouteFade>
  );
}

let lastTeacherPath: string | null = null;

function normalizeTeacherSectionPath(pathname: string): string {
  if (pathname === '/teacher/schedule' || pathname === '/teacher/') {
    return '/teacher';
  }
  return pathname;
}

export function SectionRouteTransition({ children }: { children: ReactNode }) {
  const location = useLocation();
  const pathname = location.pathname;
  const teacherPath = pathname.startsWith('/teacher')
    ? normalizeTeacherSectionPath(pathname)
    : pathname;

  const shouldAnimate =
    lastTeacherPath !== null &&
    lastTeacherPath !== teacherPath &&
    pathname.startsWith('/teacher') &&
    lastTeacherPath.startsWith('/teacher');

  useEffect(() => {
    if (pathname.startsWith('/teacher')) {
      lastTeacherPath = teacherPath;
    } else {
      lastTeacherPath = null;
    }
    routeLog.debug('teacher section route', { pathname, teacherPath, shouldAnimate });
  }, [pathname, teacherPath, shouldAnimate]);

  return (
    <RouteFade routeKey={pathname} variant='nested' alwaysAnimate={shouldAnimate}>
      {children}
    </RouteFade>
  );
}
