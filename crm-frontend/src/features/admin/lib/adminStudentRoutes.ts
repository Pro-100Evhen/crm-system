export function studentProfilePath(groupId: number, studentId: number): string {
  return `/admin/groups/${groupId}/students/${studentId}`;
}

export function parseStudentProfilePath(pathname: string): {
  groupId: number;
  studentId: number;
} | null {
  const match = pathname.match(/^\/admin\/groups\/(\d+)\/students\/(\d+)$/);
  if (!match) return null;
  return {
    groupId: Number(match[1]),
    studentId: Number(match[2]),
  };
}
