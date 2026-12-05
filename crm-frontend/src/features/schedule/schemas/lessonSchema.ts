import { z } from 'zod';

const repeatFrequencies = ['daily', 'weekly'] as const;
const repeatModes = ['interval', 'weekdays'] as const;
const periodTypes = ['month', 'end_date'] as const;

export const lessonFormSchema = z
  .object({
    group_id: z.coerce.number().int().positive('Оберіть групу'),
    course_id: z.coerce.number().int().positive('Оберіть курс'),
    teacher_id: z.union([z.coerce.number().int().positive(), z.literal('')]).optional(),
    start_time: z.string().min(1, 'Вкажіть час початку'),
    end_time: z.string().min(1, 'Вкажіть час закінчення'),
    cancelled: z.boolean().default(false),
    repeating: z.boolean().default(false),
    repeat_mode: z.enum(repeatModes).default('weekdays'),
    frequency: z.enum(repeatFrequencies).optional(),
    repeat_count: z.coerce.number().int().min(1).max(52).optional(),
    period_type: z.enum(periodTypes).default('month'),
    end_date: z.string().optional(),
    weekday_1: z.boolean().default(false),
    weekday_2: z.boolean().default(false),
    weekday_3: z.boolean().default(false),
    weekday_4: z.boolean().default(false),
    weekday_5: z.boolean().default(false),
    weekday_6: z.boolean().default(false),
    weekday_7: z.boolean().default(false),
  })
  .refine((data) => new Date(data.end_time).getTime() > new Date(data.start_time).getTime(), {
    message: 'Час закінчення має бути пізніше за час початку',
    path: ['end_time'],
  })
  .refine(
    (data) => {
      if (!data.repeating) {
        return true;
      }
      if (data.repeat_mode === 'interval') {
        return data.frequency != null && data.repeat_count != null && data.repeat_count >= 1;
      }
      return true;
    },
    { message: 'Вкажіть періодичність і кількість повторів', path: ['repeat_count'] },
  )
  .refine(
    (data) => {
      if (!data.repeating || data.repeat_mode !== 'weekdays') {
        return true;
      }
      return [1, 2, 3, 4, 5, 6, 7].some((d) => data[`weekday_${d}` as keyof typeof data] === true);
    },
    { message: 'Оберіть хоча б один день тижня', path: ['weekday_1'] },
  )
  .refine(
    (data) => {
      if (!data.repeating || data.repeat_mode !== 'weekdays' || data.period_type !== 'end_date') {
        return true;
      }
      return Boolean(data.end_date && data.end_date.length > 0);
    },
    { message: 'Вкажіть дату закінчення періоду', path: ['end_date'] },
  );

export type LessonFormValues = z.infer<typeof lessonFormSchema>;

export function parseLessonTeacherId(teacherId: LessonFormValues['teacher_id']): number | null {
  if (teacherId === '' || teacherId === undefined) {
    return null;
  }
  return teacherId;
}

export function selectedWeekdaysFromForm(values: LessonFormValues): number[] {
  const days: number[] = [];
  for (let d = 1; d <= 7; d++) {
    if (values[`weekday_${d}` as keyof LessonFormValues] === true) {
      days.push(d);
    }
  }
  return days;
}

export const attendanceStatuses = ['present', 'absent', 'late', 'excused'] as const;

const gradeFieldSchema = z
  .union([z.string(), z.number()])
  .optional()
  .refine(
    (val) => {
      if (val === '' || val === undefined || val === null) {
        return true;
      }
      const n = typeof val === 'number' ? val : Number(val);
      return Number.isInteger(n) && n >= 0 && n <= 12;
    },
    { message: 'Оцінка — ціле число від 0 до 12' },
  );

export const attendanceJournalSchema = z.object({
  records: z.array(
    z.object({
      student_id: z.number().int().positive(),
      status: z.enum(attendanceStatuses),
      grade: gradeFieldSchema,
      notes: z.string().max(2000).optional().nullable(),
    }),
  ),
});

export type AttendanceJournalFormValues = z.infer<typeof attendanceJournalSchema>;

export function parseAttendanceGrade(
  grade: AttendanceJournalFormValues['records'][number]['grade'],
): number | null {
  if (grade === '' || grade === undefined || grade === null) {
    return null;
  }
  const n = typeof grade === 'number' ? grade : Number(grade);
  if (!Number.isFinite(n)) {
    return null;
  }
  const rounded = Math.round(n);
  if (rounded < 0 || rounded > 12) {
    return null;
  }
  return rounded;
}
