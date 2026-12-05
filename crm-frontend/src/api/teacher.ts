import { api } from '@/lib/http/client';

export async function fetchTeacherGroups() {
  return api.get('/api/teacher/groups');
}

export async function updateGroupDefaultLessonUrl(
  groupId: number,
  defaultLessonUrl: string | null,
) {
  return api.patch(`/api/teacher/groups/${groupId}`, {
    default_lesson_url: defaultLessonUrl ?? '',
  });
}

export async function updateLessonMeetingUrl(lessonId: number, meetingUrl: string | null) {
  return api.patch(`/api/teacher/lessons/${lessonId}/meeting-link`, {
    meeting_url: meetingUrl ?? '',
  });
}

export async function updateStudentGrade(groupId: number, studentId: number, grade: number) {
  return api.patch(`/api/teacher/groups/${groupId}/students/${studentId}/grade`, {
    grade,
  });
}

export async function fetchTeacherGroupStudents(groupId: number) {
  return api.get<{
    status: string;
    data: { students?: { id: number; name: string; email?: string }[] };
  }>(`/api/teacher/groups/${groupId}`);
}
