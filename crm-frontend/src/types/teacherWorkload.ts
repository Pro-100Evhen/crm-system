export type WorkloadPeriod = 'week' | 'month';

export interface TeacherWorkloadRow {
  teacher_id: number;
  teacher_name: string;
  lessons_count: number;
  hours: number;
}

export interface TeacherWorkloadSummary {
  period: WorkloadPeriod;
  from: string;
  to: string;
  total_lessons: number;
  total_hours: number;
  teachers: TeacherWorkloadRow[];
  unassigned_lessons: number;
  selected_teacher?: {
    teacher_id: number;
    lessons_count: number;
    hours: number;
  };
}

export interface TeacherSalaryPreview {
  teacher_id: number;
  period: WorkloadPeriod;
  from: string;
  to: string;
  lessons_count: number;
  rate: number;
  total_salary: number;
  currency: string;
}
