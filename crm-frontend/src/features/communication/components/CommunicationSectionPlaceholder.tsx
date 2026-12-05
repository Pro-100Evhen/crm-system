import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Sparkles } from 'lucide-react';

import {
  COMMUNICATION_NAV_GROUPS,
  COMMUNICATION_ROUTES,
  type CommunicationPlaceholderSection,
} from '@/features/communication/config/communicationHubConfig';
import { btnPrimary, card, muted, textPrimary } from '@/styles/theme';

interface CommunicationSectionPlaceholderProps {
  sectionId: CommunicationPlaceholderSection;
}

export default function CommunicationSectionPlaceholder({
  sectionId,
}: CommunicationSectionPlaceholderProps) {
  const { t } = useTranslation();

  const navItem = COMMUNICATION_NAV_GROUPS.flatMap((group) => group.items).find(
    (item) => item.id === sectionId,
  );
  const Icon = navItem?.icon;

  const featureKeys = [
    `Communication.hub.${sectionId}.feature1`,
    `Communication.hub.${sectionId}.feature2`,
    `Communication.hub.${sectionId}.feature3`,
  ] as const;

  return (
    <div className='flex h-full min-h-[28rem] items-center justify-center p-4 sm:p-8'>
      <div className={`${card} w-full max-w-2xl p-6 sm:p-8`}>
        <div className='mb-6 flex items-start gap-4'>
          {Icon ? (
            <div className='flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-400/30 dark:bg-blue-500/15 dark:text-blue-300'>
              <Icon size={28} />
            </div>
          ) : null}
          <div className='min-w-0 flex-1'>
            <div className='mb-2 inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-amber-700 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-300'>
              <Sparkles size={12} />
              {t('Communication.hub.comingSoon')}
            </div>
            <h2 className={`text-xl font-bold ${textPrimary}`}>
              {t(`Communication.hub.${sectionId}`)}
            </h2>
            <p className={`mt-2 text-sm leading-relaxed ${muted}`}>
              {t(`Communication.hub.${sectionId}Intro`)}
            </p>
          </div>
        </div>

        <ul className='space-y-3'>
          {featureKeys.map((key) => (
            <li
              key={key}
              className='flex items-start gap-3 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)]/60 px-4 py-3 text-sm text-[var(--color-text-secondary)]'
            >
              <span className='mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-500' />
              <span>{t(key)}</span>
            </li>
          ))}
        </ul>

        <div className='mt-8 flex flex-wrap gap-3'>
          <Link to={COMMUNICATION_ROUTES.direct} className={`${btnPrimary} text-sm`}>
            {t('Communication.hub.openDirect')}
            <ArrowRight size={16} />
          </Link>
          <Link
            to={COMMUNICATION_ROUTES.friends}
            className='inline-flex items-center gap-2 rounded-lg border border-[var(--color-border)] px-4 py-2.5 text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-hover-surface)]'
          >
            {t('Communication.hub.openFriends')}
          </Link>
        </div>
      </div>
    </div>
  );
}
