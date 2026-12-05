type AttendanceLabelEntry = readonly [key: string, i18nKey: string, defaultValue: string];

export const ATTENDANCE_PERIOD_LABEL_ENTRIES = [
  ['month', 'Attendance.period.month', 'Місяць'],
  ['quarter', 'Attendance.period.quarter', 'Квартал'],
  ['year', 'Attendance.period.year', 'Рік'],
  ['custom', 'Attendance.period.custom', 'Свій період'],
] as const satisfies readonly AttendanceLabelEntry[];

export const ATTENDANCE_CUSTOM_RANGE_LABEL_ENTRIES = [
  ['from', 'Attendance.period.from', 'Від'],
  ['to', 'Attendance.period.to', 'До'],
] as const satisfies readonly AttendanceLabelEntry[];

export const ATTENDANCE_SUMMARY_LABEL_ENTRIES = [
  ['rate', 'Attendance.summary.rate', 'Відвідуваність'],
  ['attended', 'Attendance.summary.attended', 'Відміток'],
  ['incomplete', 'Attendance.summary.incomplete', 'Незаповнені журнали'],
  ['change', 'Attendance.summary.change', 'Зміна до попереднього'],
] as const satisfies readonly AttendanceLabelEntry[];

export const ATTENDANCE_BREAKDOWN_LABEL_ENTRIES = [
  ['title', 'Attendance.breakdown.title', 'По групах'],
  ['groupColumn', 'Attendance.breakdown.group', 'Група'],
  ['rate', 'Attendance.breakdown.rate', '%'],
  ['present', 'Attendance.breakdown.present', 'Вчасно'],
  ['late', 'Attendance.breakdown.late', 'Запізнення'],
  ['absent', 'Attendance.breakdown.absent', 'Пропуски'],
  ['excused', 'Attendance.breakdown.excused', 'Поважні'],
  ['incomplete', 'Attendance.breakdown.incomplete', 'Незаповнені'],
  ['noGroups', 'Attendance.breakdown.empty', 'Немає даних за обраний період'],
] as const satisfies readonly AttendanceLabelEntry[];

export const ATTENDANCE_ALERTS_LABEL_ENTRIES = [
  ['title', 'Attendance.alerts.title', 'Алерти'],
  ['consecutiveAbsent', 'Attendance.alerts.consecutiveAbsent', 'Серія пропусків'],
  ['lateToday', 'Attendance.alerts.lateToday', 'Запізнення сьогодні'],
  ['consecutiveLate', 'Attendance.alerts.consecutiveLate', 'Серія запізнень'],
  ['systematicLate', 'Attendance.alerts.systematicLate', 'Систематичні запізнення'],
  ['empty', 'Attendance.alerts.empty', 'Проблемних кейсів не виявлено'],
  [
    'scopeFiltered',
    'Attendance.alerts.scopeFiltered',
    'Показано алерти лише для обраного scope (група / викладач / курс)',
  ],
  ['scopeGlobal', 'Attendance.alerts.scopeGlobal', 'Алерти по всій CRM без scope-фільтрів'],
] as const satisfies readonly AttendanceLabelEntry[];

export const ATTENDANCE_JOURNALS_LABEL_ENTRIES = [
  ['title', 'Attendance.journals.title', 'Журнали'],
  ['subtitle', 'Attendance.journals.subtitle', 'Минулі заняття (лише перегляд)'],
  ['lessonDate', 'Attendance.journals.lessonDate', 'Дата заняття'],
  ['filled', 'Attendance.journals.filled', '{{filled}} / {{expected}}'],
  ['notFilled', 'Attendance.journals.notFilled', 'Не заповнено'],
  ['partial', 'Attendance.journals.partial', 'Частково'],
  ['view', 'Attendance.journals.view', 'Переглянути'],
  ['empty', 'Attendance.journals.empty', 'Немає занять за обраний період'],
  ['refresh', 'common.refresh', 'Оновити'],
] as const satisfies readonly AttendanceLabelEntry[];

export const ATTENDANCE_SCOPE_LABEL_ENTRIES = [
  ['group', 'common.group', 'Група'],
  ['teacher', 'common.teacher', 'Викладач'],
  ['course', 'common.course', 'Курс'],
  ['allGroups', 'common.allGroups', 'Усі групи'],
  ['allTeachers', 'Attendance.allTeachers', 'Усі викладачі'],
  ['allCourses', 'Attendance.allCourses', 'Усі курси'],
  [
    'courseHint',
    'Attendance.courseFilterHint',
    'Фільтр за шаблоном курсу (course_id на занятті), не за group_course_id',
  ],
] as const satisfies readonly AttendanceLabelEntry[];
