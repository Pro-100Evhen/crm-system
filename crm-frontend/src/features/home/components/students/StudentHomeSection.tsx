import { useStudentHomeSection } from '@/features/home/hooks/useStudentHomeSection';
import StudentAttendanceSection from '@/features/home/components/students/StudentAttendanceSection';
import StudentEditProfileModal from '@/features/student/components/StudentEditProfile';
import StudentGroupScheduleModal from '@/features/home/components/StudentGroupScheduleModal';
import StudentLearningSection from '@/features/home/components/students/StudentLearningSection';
import StudentProfileSection from '@/features/home/components/students/StudentProfileSection';
import StudentQuickActionsSection from '@/features/home/components/students/StudentQuickActionsSection';
import type { StudentHomeSectionProps } from '@/features/home/components/students/studentHomeTypes';

export type {
  StudentHomeCoursePreview,
  StudentHomeGroupPreview,
} from '@/features/home/components/students/studentHomeTypes';

export default function StudentHomeSection({
  user,
  onOpenChats,
  onOpenFriends,
  chatsUnreadCount = 0,
  friendsPendingCount = 0,
}: StudentHomeSectionProps) {
  const {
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
  } = useStudentHomeSection(user);

  return (
    <div className='mb-8 space-y-8'>
      <StudentProfileSection
        user={user}
        displayName={displayName}
        displayEmail={displayEmail}
        phoneValue={phoneValue}
        onEditProfile={() => setProfileModalOpen(true)}
      />

      <StudentQuickActionsSection
        chatsUnreadCount={chatsUnreadCount}
        friendsPendingCount={friendsPendingCount}
        onOpenChats={onOpenChats}
        onOpenFriends={onOpenFriends}
      />

      <StudentLearningSection
        isLoading={isLoading}
        activeCourse={activeCourse}
        activeGroup={activeGroup}
        notAssigned={notAssigned}
        onOpenSchedule={setScheduleGroup}
      />

      <StudentAttendanceSection
        isLoading={isLoading}
        attendanceHistory={attendanceHistory}
        attendancePagination={attendancePagination}
      />

      {scheduleGroup ? (
        <StudentGroupScheduleModal
          open
          groupId={scheduleGroup.id}
          groupName={scheduleGroup.name}
          onClose={() => setScheduleGroup(null)}
        />
      ) : null}

      <StudentEditProfileModal open={profileModalOpen} onClose={() => setProfileModalOpen(false)} />
    </div>
  );
}
