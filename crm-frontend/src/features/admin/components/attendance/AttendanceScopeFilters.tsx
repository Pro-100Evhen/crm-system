import Select from '@/components/ui/Select';
import { ATTENDANCE_SCOPE_FILTER_FIELDS } from '@/features/admin/lib/attendanceScopeFiltersConfig';
import type { AttendanceScopeLabels } from '@/features/admin/lib/attendancePageLabels';
import { card } from '@/styles/theme';

export interface AttendanceScopeFiltersState {
  groupId: number | '';
  teacherId: number | '';
  courseId: number | '';
}

export interface AttendanceScopeFiltersHandlers {
  onGroupChange: (value: number | '') => void;
  onTeacherChange: (value: number | '') => void;
  onCourseChange: (value: number | '') => void;
}

export interface AttendanceScopeFiltersOptions {
  group: { value: number; label: string }[];
  teacher: { value: number; label: string }[];
  course: { value: number; label: string }[];
}

export interface AttendanceScopeFiltersProps {
  scope: {
    values: AttendanceScopeFiltersState;
    handlers: AttendanceScopeFiltersHandlers;
    options: AttendanceScopeFiltersOptions;
    labels: AttendanceScopeLabels;
  };
}

export default function AttendanceScopeFilters({ scope }: AttendanceScopeFiltersProps) {
  const { values, handlers, options, labels } = scope;
  const fieldState = {
    group: {
      value: values.groupId,
      onChange: handlers.onGroupChange,
      options: options.group,
    },
    teacher: {
      value: values.teacherId,
      onChange: handlers.onTeacherChange,
      options: options.teacher,
    },
    course: {
      value: values.courseId,
      onChange: handlers.onCourseChange,
      options: options.course,
    },
  } as const;

  return (
    <div className={`${card} grid gap-3 p-4 sm:grid-cols-3`}>
      {ATTENDANCE_SCOPE_FILTER_FIELDS.map((field) => {
        const state = fieldState[field.key];
        const select = (
          <Select
            label={field.label(labels)}
            value={state.value}
            onChange={state.onChange}
            options={state.options}
            placeholder={field.placeholder(labels)}
            clearable
          />
        );

        if (!field.hint) {
          return <div key={field.key}>{select}</div>;
        }

        return (
          <div key={field.key} className='space-y-1'>
            {select}
            <p className='text-xs text-[var(--color-text-muted)]'>{field.hint(labels)}</p>
          </div>
        );
      })}
    </div>
  );
}
