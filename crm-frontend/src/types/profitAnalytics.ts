export type ProfitPeriod = 'month' | 'quarter' | 'year' | 'custom';

export type ProfitAnalyticsMode = 'simulated' | 'payments';

export interface ProfitStudentSettlement {
  student_id: number;
  student_name: string;
  paid_amount: number;
  expected_amount: number;
}

export interface ProfitStudentDebtor extends ProfitStudentSettlement {
  debt_amount: number;
}

export interface ProfitGroupBreakdown {
  group_id: number;
  group_name: string;
  teacher_id: number | null;
  teacher_name: string | null;
  revenue: number;
  expenses: number;
  profit: number;
  completed_lessons: number;
  teacher_salary: number;
  students_paid: ProfitStudentSettlement[];
  students_debtors: ProfitStudentDebtor[];
}

export interface ProfitAnalyticsSummary {
  revenue: number;
  expenses: number;
  profit: number;
  previous_revenue: number;
  previous_expenses: number;
  previous_profit: number;
  change_percent: number | null;
  profit_change_percent: number | null;
}

export interface ProfitAnalyticsSeriesPoint {
  key: string;
  label: string;
  revenue: number;
  expenses: number;
  profit: number;
}

export interface ProfitAnalyticsPayload {
  period: ProfitPeriod;
  from: string;
  to: string;
  mode: ProfitAnalyticsMode;
  summary: ProfitAnalyticsSummary;
  series: ProfitAnalyticsSeriesPoint[];
  breakdown: {
    groups: ProfitGroupBreakdown[];
  };
}

export interface ProfitAnalyticsQueryParams {
  period: ProfitPeriod;
  from?: string;
  to?: string;
  anchor?: string;
}
