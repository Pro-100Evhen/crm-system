import type { TFunction } from 'i18next';

import type { ProfitPeriod } from '@/types/profitAnalytics';

export function buildProfitPeriodLabels(t: TFunction): Record<ProfitPeriod, string> {
  return {
    month: t('Profit.periodMonth', 'Місяць'),
    quarter: t('Profit.periodQuarter', 'Квартал'),
    year: t('Profit.periodYear', 'Рік'),
    custom: t('Profit.periodCustom', 'Діапазон'),
  };
}

export function buildProfitSummaryLabels(t: TFunction) {
  return {
    revenue: t('Profit.revenue', 'Дохід'),
    expenses: t('Profit.expenses', 'Витрати'),
    profit: t('Profit.profit', 'Прибуток'),
    profitChange: t('Profit.profitChange', 'Зміна прибутку'),
  };
}

export function buildProfitCustomRangeLabels(t: TFunction) {
  return {
    from: t('Profit.rangeFrom', 'Від'),
    to: t('Profit.rangeTo', 'До'),
  };
}

export function buildProfitBreakdownLabels(t: TFunction) {
  return {
    title: t('Profit.groupsTitle', 'Статистика по групах'),
    lessons: t('Profit.lessons', 'Заняття'),
    revenue: t('Profit.revenue', 'Дохід'),
    salary: t('Profit.teacherSalary', 'ЗП викладача'),
    profit: t('Profit.profit', 'Прибуток'),
    paid: t('Profit.studentsPaid', 'Оплатили'),
    paidHint: t(
      'Profit.studentsPaidHint',
      'Студенти з нарахуванням за завершені заняття групи у цьому періоді',
    ),
    debtors: t('Profit.studentsDebtors', 'Боржники'),
    noPaid: t('Profit.noPaid', 'Немає студентів із нарахуванням'),
    noPaidHint: t('Profit.noPaidHint', 'У цій групі не було завершених занять за обраний період'),
    noDebtors: t('Profit.noDebtors', 'Боржників немає'),
    noGroups: t('Profit.noGroups', 'Немає завершених занять по групах'),
    groupColumn: t('Profit.groupColumn', 'Група'),
    teacher: t('Profit.teacher', 'Викладач'),
  };
}

export type ProfitSummaryLabels = ReturnType<typeof buildProfitSummaryLabels>;
export type ProfitBreakdownLabels = ReturnType<typeof buildProfitBreakdownLabels>;
export type ProfitCustomRangeLabels = ReturnType<typeof buildProfitCustomRangeLabels>;
