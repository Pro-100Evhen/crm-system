import {
  Settings,
  Briefcase,
  Calendar,
  Database,
  LucideHome,
  MessageCircle,
  UserPlus,
  Layers,
  ClipboardCheck,
  DollarSign,
  University,
  StickyNote,
  ShieldUser,
  UsersRound,
} from 'lucide-react';
import { ADMIN_ROUTES } from '@/features/admin/config/adminConstants';
import { parseStudentProfilePath } from '@/features/admin/lib/adminStudentRoutes';
import type { TFunction } from 'i18next';
import type { AdminMenuSection } from '@/features/admin/layout/AdminLayout';

export function getAdminMenuConfig(
  t: TFunction,
  pendingJobApplicationsCount = 0,
  adminNotesCount = 0,
  managerOnly = false,
): AdminMenuSection[] {
  const applicationsBadge =
    pendingJobApplicationsCount > 0 ? String(pendingJobApplicationsCount) : undefined;
  const notesBadge = adminNotesCount > 0 ? String(adminNotesCount) : undefined;

  const menu: AdminMenuSection[] = [
    {
      title: t('AdminMenu.overview'),
      items: [
        {
          name: t('AdminMenu.dashboard'),
          path: ADMIN_ROUTES.dashboard,
          desc: t('AdminMenu.dashboardDesc'),
          icon: <LucideHome size={18} />,
        },
        {
          name: t('AdminMenu.profit'),
          path: ADMIN_ROUTES.profit,
          desc: t('AdminMenu.profitDesc'),
          icon: <DollarSign size={18} />,
        },
      ],
    },
    {
      title: t('AdminMenu.people'),
      items: [
        {
          name: t('AdminMenu.teachers'),
          path: '/admin/teachers',
          desc: t('AdminMenu.teachersDesc'),
          icon: <Briefcase size={18} />,
        },
        {
          name: t('AdminMenu.team'),
          path: ADMIN_ROUTES.team,
          desc: t('AdminMenu.teamDesc'),
          icon: <UsersRound size={18} />,
        },
      ],
    },
    {
      title: t('AdminMenu.education'),
      items: [
        {
          name: t('AdminMenu.groups'),
          path: '/admin/groups',
          desc: t('AdminMenu.groupsDescUnified'),
          icon: <Layers size={18} />,
        },
        {
          name: t('AdminMenu.courses'),
          path: '/admin/courses',
          desc: t('AdminMenu.coursesDesc'),
          icon: <University size={18} />,
        },
        {
          name: t('AdminMenu.attendance'),
          path: ADMIN_ROUTES.attendance,
          desc: t('AdminMenu.attendanceDesc'),
          icon: <ClipboardCheck size={18} />,
        },
        {
          name: t('AdminMenu.schedule'),
          path: '/admin/schedule',
          desc: t('AdminMenu.scheduleDesc'),
          icon: <Calendar size={18} />,
        },
      ],
    },
    {
      title: t('AdminMenu.communication'),
      items: [
        {
          name: t('AdminMenu.chats'),
          path: '/communication/direct',
          desc: t('AdminMenu.chatsDesc'),
          icon: <MessageCircle size={18} />,
        },
        {
          name: t('AdminMenu.friends'),
          path: '/communication/friends',
          desc: t('AdminMenu.friendsDesc'),
          icon: <UserPlus size={18} />,
        },
      ],
    },
    {
      title: t('AdminMenu.system'),
      items: [
        {
          name: t('AdminMenu.notes'),
          path: '/admin/notes',
          desc: t('AdminMenu.notesDesc'),
          icon: <StickyNote size={18} />,
          badge: notesBadge,
        },
        {
          name: t('AdminMenu.logs'),
          path: '/admin/logs',
          desc: t('AdminMenu.logsDesc'),
          icon: <Database size={18} />,
        },
        {
          name: t('AdminMenu.administration'),
          path: ADMIN_ROUTES.administration,
          desc: t('AdminMenu.administrationDesc'),
          icon: <ShieldUser size={18} />,
          badge: applicationsBadge,
          counter: true,
        },
        {
          name: t('AdminMenu.settings'),
          path: '/admin/settings',
          desc: t('AdminMenu.settingsDesc'),
          icon: <Settings size={18} />,
        },
      ],
    },
  ];

  if (managerOnly) {
    return menu
      .map((section) => ({
        ...section,
        items: section.items.filter((item) => {
          const path = item.path;
          if (path === ADMIN_ROUTES.dashboard || path === ADMIN_ROUTES.profit) {
            return false;
          }
          if (
            path === '/admin/teachers' ||
            path === '/admin/courses' ||
            path === '/admin/attendance'
          ) {
            return false;
          }
          if (path === '/admin/logs' || path === ADMIN_ROUTES.administration) {
            return false;
          }
          return true;
        }),
      }))
      .filter((section) => section.items.length > 0);
  }

  return menu;
}

function isAdministrationPath(pathname: string): boolean {
  return (
    pathname === ADMIN_ROUTES.administration ||
    pathname.startsWith(`${ADMIN_ROUTES.administration}/`)
  );
}

export function resolveAdminActiveTab(pathname: string, t: TFunction) {
  const profile = parseStudentProfilePath(pathname);
  if (profile) {
    return { name: t('StudentProfile.title'), section: t('AdminMenu.education') };
  }

  if (
    pathname === ADMIN_ROUTES.jobApplications ||
    pathname.startsWith(`${ADMIN_ROUTES.jobApplications}/`)
  ) {
    return { name: t('AdminMenu.jobApplications'), section: t('AdminMenu.system') };
  }

  if (pathname === ADMIN_ROUTES.vacancies || pathname.startsWith(`${ADMIN_ROUTES.vacancies}/`)) {
    return { name: t('AdminMenu.vacancies'), section: t('AdminMenu.system') };
  }

  if (
    pathname === ADMIN_ROUTES.registrationRequests ||
    pathname.startsWith(`${ADMIN_ROUTES.registrationRequests}/`)
  ) {
    return { name: t('AdminMenu.registrationRequests'), section: t('AdminMenu.system') };
  }

  if (isAdministrationPath(pathname)) {
    return { name: t('AdminMenu.administration'), section: t('AdminMenu.system') };
  }

  const menu = getAdminMenuConfig(t);
  for (const section of menu) {
    const found = section.items.find((item) => item.path === pathname);
    if (found) return { name: found.name, section: section.title };
  }
  return { name: t('AdminMenu.dashboard'), section: t('AdminMenu.overview') };
}
