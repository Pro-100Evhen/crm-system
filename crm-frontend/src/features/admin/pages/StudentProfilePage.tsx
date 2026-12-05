import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import GroupStudentCabinet from '@/features/admin/components/groups/GroupStudentCabinet';
import GroupStudentTransferModal from '@/features/admin/components/groups/GroupStudentTransferModal';
import { ADMIN_ROUTES } from '@/features/admin/config/adminConstants';
import { useGroupManagement, useGroupRosterMutations } from '@/hooks/queries/useGroupManagement';
import type { GroupRosterStudent } from '@/types/groupManagement';
import { btnSecondary } from '@/styles/theme';

export default function StudentProfilePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();
  const groupId = Number(params.groupId);
  const studentId = Number(params.studentId);

  const { data: groupManagement, isLoading } = useGroupManagement(
    groupId,
    Number.isFinite(groupId),
  );
  const mutations = useGroupRosterMutations(groupId);
  const [transferStudent, setTransferStudent] = useState<GroupRosterStudent | null>(null);

  const backTo = useMemo(() => {
    const from = (location.state as { from?: string } | null)?.from;
    if (from) return from;
    return ADMIN_ROUTES.groups;
  }, [location.state]);

  const rosterStudent = useMemo(() => {
    if (!groupManagement) return null;
    const all = [...groupManagement.students, ...groupManagement.archived_students];
    return all.find((student) => student.id === studentId) ?? null;
  }, [groupManagement, studentId]);

  const groupName = groupManagement?.group.name ?? `#${groupId}`;

  if (isLoading) {
    return <p className='text-sm text-slate-500'>{t('GroupsTab.management.loading')}</p>;
  }

  if (!rosterStudent) {
    return (
      <div className='space-y-4'>
        <button
          type='button'
          onClick={() => navigate(backTo)}
          className={`${btnSecondary} text-xs`}
        >
          <ArrowLeft size={14} />
          {t('StudentProfile.back')}
        </button>
        <p className='text-sm text-red-600'>{t('GroupsTab.management.loadError')}</p>
      </div>
    );
  }

  return (
    <div className='space-y-4 sm:space-y-6'>
      <div className='space-y-2'>
        <button
          type='button'
          onClick={() => navigate(backTo)}
          className={`${btnSecondary} text-xs`}
        >
          <ArrowLeft size={14} />
          {t('StudentProfile.back')}
        </button>
        <nav className='text-xs text-[var(--color-text-muted)]'>
          <Link to={ADMIN_ROUTES.groups} className='hover:text-blue-600 dark:hover:text-blue-400'>
            {t('AdminMenu.groups')}
          </Link>
          <span className='mx-2'>/</span>
          <span>{groupName}</span>
          <span className='mx-2'>/</span>
          <span className='text-[var(--color-text-secondary)]'>{rosterStudent.name}</span>
        </nav>
        <h1 className='text-xl font-bold sm:text-2xl'>{t('StudentProfile.title')}</h1>
      </div>

      <GroupStudentCabinet
        groupId={groupId}
        student={rosterStudent}
        onClose={() => navigate(backTo)}
        onTransfer={setTransferStudent}
        onArchive={(student) => {
          void mutations.archiveStudent.mutateAsync(student.id).then(() => navigate(backTo));
        }}
        mutation={mutations.updateStudent}
        archiving={mutations.archiveStudent.isPending}
        readOnly={rosterStudent.membership_status === 'archived'}
      />

      <GroupStudentTransferModal
        open={transferStudent != null}
        groupId={groupId}
        student={transferStudent}
        onClose={() => setTransferStudent(null)}
        mutation={mutations.transferStudent}
      />
    </div>
  );
}
