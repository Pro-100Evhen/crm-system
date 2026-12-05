export interface ChartDataPoint {
  id: string;
  label: string;
  value: string;
  change: string;
  color: string;
  icon: React.ReactNode;
  chart: number[];
  link?: string;
}

export interface PeriodSelectProps {
  options: string[];
  selectedMonths: string[];
  onChange: (months: string[]) => void;
}
