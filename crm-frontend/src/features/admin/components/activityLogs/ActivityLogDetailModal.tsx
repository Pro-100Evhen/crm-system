import { History, Info, ArrowRight } from 'lucide-react';
import type { ActivityLog } from '@/types/activityLog';
import {
  formatActivityLogDate,
  formatPropertyValue,
  formatSubjectType,
  getCauserName,
} from '@/features/admin/lib/activityLogFormatters';
import {
  modalHeader,
  modalOverlay,
  modalPanel,
  muted,
  panelInset,
  textPrimary,
} from '@/styles/theme';

interface ActivityLogDetailModalProps {
  log: ActivityLog;
  systemActorLabel: string;
  onClose: () => void;
}

export default function ActivityLogDetailModal({
  log,
  systemActorLabel,
  onClose,
}: ActivityLogDetailModalProps) {
  return (
    <div className='fixed inset-0 z-[100] flex items-center justify-center p-4'>
      <button type='button' className={modalOverlay} aria-label='Закрити' onClick={onClose} />
      <div role='dialog' aria-modal='true' className={`${modalPanel} max-w-3xl overflow-hidden`}>
        <div className={`${modalHeader} items-start ${panelInset}`}>
          <div>
            <h3 className={`flex items-center gap-2 text-lg font-semibold ${textPrimary}`}>
              <History size={20} className='text-blue-600 dark:text-blue-400' /> Історія змін
            </h3>
            <p className={`mt-1 text-xs ${muted}`}>
              {formatSubjectType(log.subject_type)} #{log.subject_id} •{' '}
              {formatActivityLogDate(log.created_at)} •{' '}
              <span className='text-blue-600 font-medium'>
                {getCauserName(log, systemActorLabel)}
              </span>
            </p>
          </div>
          <button
            type='button'
            onClick={onClose}
            className='shrink-0 px-3 py-1.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-white transition-colors'
          >
            Закрити
          </button>
        </div>

        <div className='p-6 space-y-4 max-h-[70vh] overflow-y-auto'>
          {log.properties?.attributes ? (
            <div className='grid grid-cols-1 gap-4'>
              {Object.keys(log.properties.attributes).map((key) => {
                const oldValue = log.properties.old?.[key];
                const newValue = log.properties.attributes![key];
                if (JSON.stringify(oldValue) === JSON.stringify(newValue)) return null;

                return (
                  <div key={key} className='bg-slate-50 p-4 rounded-xl border border-slate-200'>
                    <div className='text-xs text-slate-500 font-semibold uppercase mb-3 flex items-center gap-2'>
                      <Info size={12} className='text-blue-600' /> {key}
                    </div>
                    <div className='flex flex-col md:flex-row md:items-center gap-4'>
                      {log.event === 'updated' && (
                        <>
                          <div className='flex-1 p-3 bg-red-50 border border-red-100 rounded-lg'>
                            <div className='text-xs text-red-600 font-medium mb-1'>Було</div>
                            <div className='text-red-700 text-sm break-all'>
                              {formatPropertyValue(oldValue)}
                            </div>
                          </div>
                          <ArrowRight size={18} className='text-slate-400 hidden md:block' />
                        </>
                      )}
                      <div className='flex-1 p-3 bg-emerald-50 border border-emerald-100 rounded-lg'>
                        <div className='text-xs text-emerald-700 font-medium mb-1'>Стало</div>
                        <div className='text-emerald-800 text-sm font-medium break-all'>
                          {formatPropertyValue(newValue)}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className='bg-slate-50 p-4 rounded-xl border border-slate-200'>
              <pre className='text-xs text-slate-700 font-mono overflow-auto'>
                {JSON.stringify(log.properties, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
