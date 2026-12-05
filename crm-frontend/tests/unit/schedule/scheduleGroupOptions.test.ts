import { describe, expect, it } from 'vitest';

import {
  firstSchedulableGroupCourse,
  firstSchedulableGroupId,
  isGroupSchedulable,
  mapScheduleGroupSelectOptions,
  resolvePresetGroupCourse,
  schedulableGroups,
} from '@/features/schedule/lib/scheduleGroupOptions';
import type { ScheduleGroupCourse, ScheduleGroupRef } from '@/types/schedule';

const groups: ScheduleGroupRef[] = [
  { id: 1, name: 'Pending A1', status: 'pending' },
  { id: 2, name: 'Active B2', status: 'active' },
];

describe('scheduleGroupOptions', () => {
  it('marks only active groups as schedulable', () => {
    expect(isGroupSchedulable(groups[0])).toBe(false);
    expect(isGroupSchedulable(groups[1])).toBe(true);
  });

  it('picks first active group as default', () => {
    expect(firstSchedulableGroupId(groups)).toBe(2);
  });

  it('disables pending groups in select options', () => {
    const options = mapScheduleGroupSelectOptions(groups, 'pending hint');
    expect(options[0]?.disabled).toBe(true);
    expect(options[1]?.disabled).toBe(false);
  });

  it('filters schedulable groups only', () => {
    expect(schedulableGroups(groups).map((group) => group.id)).toEqual([2]);
  });

  it('resolves preset group course from filters', () => {
    const groupCourses: ScheduleGroupCourse[] = [
      { id: 10, group_id: 1, course_id: 100 },
      { id: 11, group_id: 2, course_id: 101 },
    ];

    expect(resolvePresetGroupCourse(groupCourses, groups, { groupCourseId: 11 })?.id).toBe(11);
    expect(resolvePresetGroupCourse(groupCourses, groups, { groupId: 2 })?.id).toBe(11);
    expect(firstSchedulableGroupCourse(groupCourses, groups)?.id).toBe(11);
  });
});
