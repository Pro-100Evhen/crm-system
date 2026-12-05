import ListPagination from '@/components/ui/ListPagination';
import { ATTENDANCE_ALERT_PAGE_SIZE } from '@/features/admin/config/attendancePageConfig';
import {
  buildAttendanceAlertSections,
  countAttendanceAlerts,
} from '@/features/admin/lib/attendanceAlertsConfig';
import type { AttendanceAlertSection } from '@/features/admin/lib/attendanceAlertsConfig';
import type { AttendanceAlertsLabels } from '@/features/admin/lib/attendancePageLabels';
import { useClientPagination } from '@/hooks/useClientPagination';
import type {
  AttendanceAnalyticsAlerts,
  AttendanceAnalyticsThresholds,
} from '@/types/attendanceAnalytics';
import { cardPadding, textPrimary } from '@/styles/theme';

export interface AttendanceAlertsSectionModel {
  items?: AttendanceAnalyticsAlerts;
  thresholds?: AttendanceAnalyticsThresholds;
  labels: AttendanceAlertsLabels;
  scopeActive?: boolean;
}

interface AttendanceAlertsSectionProps {
  alerts: AttendanceAlertsSectionModel;
}

function AttendanceAlertCard({ section }: { section: AttendanceAlertSection }) {
  const pagination = useClientPagination(section.items, ATTENDANCE_ALERT_PAGE_SIZE, section.key);

  if (section.items.length === 0) {
    return (
      <div className='rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-4'>
        <h5 className='text-xs font-bold uppercase tracking-wide text-[var(--color-text-secondary)]'>
          {section.title}
          <span className='ml-2 text-[var(--color-text-muted)]'>(0)</span>
        </h5>
        <p className='mt-2 text-sm text-[var(--color-text-muted)]'>—</p>
      </div>
    );
  }

  return (
    <div className='rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-4'>
      <h5 className='text-xs font-bold uppercase tracking-wide text-[var(--color-text-secondary)]'>
        {section.title}
        <span className='ml-2 text-[var(--color-text-muted)]'>({section.items.length})</span>
      </h5>
      <ul className='mt-3 space-y-2 text-sm text-[var(--color-text-secondary)]'>
        {pagination.items.map((item, index) => (
          <li key={`${section.key}-${index}`} className='truncate'>
            {section.formatItem(item)}
          </li>
        ))}
      </ul>
      <ListPagination
        page={pagination.page}
        lastPage={pagination.lastPage}
        total={pagination.total}
        from={pagination.from}
        to={pagination.to}
        onPageChange={pagination.setPage}
      />
    </div>
  );
}

export default function AttendanceAlertsSection({ alerts }: AttendanceAlertsSectionProps) {
  const sections = buildAttendanceAlertSections(alerts.items, alerts.thresholds, alerts.labels);
  const totalAlerts = countAttendanceAlerts(sections);
  const scopeActive = alerts.scopeActive ?? false;

  return (
    <section className={`${cardPadding} space-y-4`}>
      <div className='space-y-1'>
        <h4 className={`text-sm font-bold uppercase tracking-wide ${textPrimary}`}>
          {alerts.labels.title}
        </h4>
        <p className='text-xs text-[var(--color-text-muted)]'>
          {scopeActive ? alerts.labels.scopeFiltered : alerts.labels.scopeGlobal}
        </p>
      </div>

      {totalAlerts === 0 ? (
        <p className='text-sm text-[var(--color-text-muted)]'>{alerts.labels.empty}</p>
      ) : (
        <div className='grid gap-4 md:grid-cols-2'>
          {sections.map((section) => (
            <AttendanceAlertCard key={section.key} section={section} />
          ))}
        </div>
      )}
    </section>
  );
}
