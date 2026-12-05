import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { STUDENT_HISTORY_PAGE_SIZE } from '@/features/admin/config/groupManagementConfig';
import {
  mapDashboardGroup,
  mapDashboardGroupCourse,
} from '@/features/home/components/students/studentHomeMappers';
import type {
  StudentAttendanceRow,
  StudentHomeGroupPreview,
} from '@/features/home/components/students/studentHomeTypes';
import { getApiErrorMessage } from '@/errors';
import { useStudentDashboard } from '@/hooks/queries/useStudentDashboard';
import { useClientPagination, type ClientPaginationResult } from '@/hooks/useClientPagination';
import type { User } from '@/types/auth';
import { notify } from '@/utils/notify';

export function useStudentHomeSection(user: User) {
  const { t } = useTranslation();
  const { data, error, isLoading } = useStudentDashboard(user.id);

  useEffect(() => {
    if (!error) {
      return;
    }

    notify(getApiErrorMessage(error, t('Home.studentDashboard.loadError')), 'error');
  }, [error, t]);

  const profileStudent = data?.student;
  const displayName = profileStudent?.name ?? user.name;
  const displayEmail = profileStudent?.email ?? user.email;
  const phoneValue =
    profileStudent?.phone?.trim() || user.phone?.trim() || t('Home.studentDashboard.notProvided');
  const notAssigned = t('Home.studentDashboard.notAssigned');

  const activeGroup = useMemo(() => {
    if (!data?.current_group) {
      return null;
    }

    return mapDashboardGroup(data.current_group);
  }, [data?.current_group]);

  const activeCourse = useMemo(() => {
    if (!data?.current_group_course?.course) {
      return null;
    }

    return mapDashboardGroupCourse(data.current_group_course, data.current_group);
  }, [data?.current_group, data?.current_group_course]);

  const [scheduleGroup, setScheduleGroup] = useState<StudentHomeGroupPreview | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const attendanceHistory: StudentAttendanceRow[] = data?.attendance_history ?? [];
  const attendancePagination: ClientPaginationResult<StudentAttendanceRow> =
    useClientPagination<StudentAttendanceRow>(
      attendanceHistory,
      STUDENT_HISTORY_PAGE_SIZE,
      user.id,
    );

  return {
    t,
    displayName,
    displayEmail,
    phoneValue,
    notAssigned,
    isLoading,
    activeGroup,
    activeCourse,
    scheduleGroup,
    setScheduleGroup,
    profileModalOpen,
    setProfileModalOpen,
    attendanceHistory,
    attendancePagination,
  };
}
