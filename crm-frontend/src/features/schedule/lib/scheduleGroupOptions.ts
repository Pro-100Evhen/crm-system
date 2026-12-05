import type { ScheduleGroupCourse, ScheduleGroupRef } from '@/types/schedule';

/** У календарі створювати заняття можна лише для активних (набраних) груп. */
export function isGroupSchedulable(group: ScheduleGroupRef): boolean {
  return group.status === 'active';
}

export function schedulableGroups(groups: ScheduleGroupRef[]): ScheduleGroupRef[] {
  return groups.filter(isGroupSchedulable);
}

export function firstSchedulableGroupId(groups: ScheduleGroupRef[]): number {
  return schedulableGroups(groups)[0]?.id ?? 0;
}

export function firstSchedulableGroupCourse(
  groupCourses: ScheduleGroupCourse[],
  groups: ScheduleGroupRef[],
): ScheduleGroupCourse | null {
  return (
    groupCourses.find((row) => {
      const group = groups.find((item) => item.id === row.group_id);

      return group != null && isGroupSchedulable(group);
    }) ?? null
  );
}

export function resolvePresetGroupCourse(
  groupCourses: ScheduleGroupCourse[],
  groups: ScheduleGroupRef[],
  filters: {
    groupCourseId?: number | '';
    groupId?: number | '';
  },
): ScheduleGroupCourse | null {
  if (filters.groupCourseId !== '' && filters.groupCourseId != null) {
    const selected = groupCourses.find((row) => row.id === filters.groupCourseId) ?? null;

    if (selected) {
      const group = groups.find((item) => item.id === selected.group_id);
      if (group && isGroupSchedulable(group)) {
        return selected;
      }
    }
  }

  if (filters.groupId !== '' && filters.groupId != null) {
    const forGroup = groupCourses.filter((row) => row.group_id === filters.groupId);

    return firstSchedulableGroupCourse(forGroup, groups);
  }

  return firstSchedulableGroupCourse(groupCourses, groups);
}

export function mapScheduleGroupSelectOptions(
  groups: ScheduleGroupRef[],
  pendingHint: string,
): { value: number; label: string; description?: string; disabled?: boolean }[] {
  return groups.map((group) => {
    const schedulable = isGroupSchedulable(group);

    return {
      value: group.id,
      label: group.name,
      description: schedulable ? undefined : pendingHint,
      disabled: !schedulable,
    };
  });
}
