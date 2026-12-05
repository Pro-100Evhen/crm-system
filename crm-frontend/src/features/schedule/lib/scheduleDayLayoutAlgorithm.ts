import overlapLayout from 'react-big-calendar/lib/utils/layout-algorithms/overlap.js';

import type { ScheduleCalendarEvent } from '@/utils/scheduleCalendar';

type CalendarAccessors = {
  start: (event: ScheduleCalendarEvent) => Date;
  end: (event: ScheduleCalendarEvent) => Date;
};

type StyledCalendarEvent = {
  event: ScheduleCalendarEvent;
  style: {
    top: number;
    height: number;
    width: number;
    xOffset: number;
  };
};

type DayLayoutParams = {
  events: ScheduleCalendarEvent[];
  minimumStartDifference: number;
  slotMetrics: unknown;
  accessors: CalendarAccessors;
};

function eventTimesOverlap(
  a: ScheduleCalendarEvent,
  b: ScheduleCalendarEvent,
  accessors: CalendarAccessors,
): boolean {
  const aStart = accessors.start(a).getTime();
  const aEnd = accessors.end(a).getTime();
  const bStart = accessors.start(b).getTime();
  const bEnd = accessors.end(b).getTime();
  return aStart < bEnd && bStart < aEnd;
}

function clusterOverlappingEvents(
  styled: StyledCalendarEvent[],
  accessors: CalendarAccessors,
): StyledCalendarEvent[][] {
  const count = styled.length;
  const parent = styled.map((_, index) => index);

  const find = (index: number): number => {
    if (parent[index] === index) {
      return index;
    }
    parent[index] = find(parent[index]);
    return parent[index];
  };

  const union = (left: number, right: number) => {
    parent[find(left)] = find(right);
  };

  for (let i = 0; i < count; i += 1) {
    for (let j = i + 1; j < count; j += 1) {
      if (eventTimesOverlap(styled[i].event, styled[j].event, accessors)) {
        union(i, j);
      }
    }
  }

  const clusters = new Map<number, StyledCalendarEvent[]>();
  for (let i = 0; i < count; i += 1) {
    const root = find(i);
    const bucket = clusters.get(root) ?? [];
    bucket.push(styled[i]);
    clusters.set(root, bucket);
  }

  return [...clusters.values()];
}

export function scheduleDayLayoutAlgorithm(params: DayLayoutParams): StyledCalendarEvent[] {
  for (const event of params.events) {
    delete event.overlapHidden;
  }

  const styled = overlapLayout(
    params as Parameters<typeof overlapLayout>[0],
  ) as StyledCalendarEvent[];
  const clusters = clusterOverlappingEvents(styled, params.accessors);

  return clusters.map((cluster) => {
    const sorted = [...cluster].sort(
      (a, b) =>
        params.accessors.start(a.event).getTime() - params.accessors.start(b.event).getTime(),
    );

    const [primary, ...rest] = sorted;

    if (rest.length > 0) {
      primary.event.overlapHidden = rest.map((item) => item.event);
    }

    return {
      event: primary.event,
      style: {
        ...primary.style,
        width: 100,
        xOffset: 0,
      },
    };
  });
}
