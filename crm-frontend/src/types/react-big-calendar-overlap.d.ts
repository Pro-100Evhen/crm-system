declare module 'react-big-calendar/lib/utils/layout-algorithms/overlap.js' {
  type OverlapLayoutParams = {
    events: unknown[];
    minimumStartDifference: number;
    slotMetrics: unknown;
    accessors: {
      start: (event: unknown) => Date;
      end: (event: unknown) => Date;
    };
  };

  type OverlapLayoutResult = {
    event: unknown;
    style: {
      top: number;
      height: number;
      width: number;
      xOffset: number;
    };
  };

  export default function overlapLayout(params: OverlapLayoutParams): OverlapLayoutResult[];
}
