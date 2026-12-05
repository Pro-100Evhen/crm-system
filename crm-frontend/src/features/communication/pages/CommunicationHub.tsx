import { useEffect, useMemo } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import CommunicationLayout from '@/layouts/CommunicationLayout';
import { NestedRouteTransition } from '@/components/RouteTransition';
import { persistCommunicationEntryReferrer } from '@/features/communication/communicationNavigation';
import {
  COMMUNICATION_ROUTES,
  findCommunicationNavItem,
} from '@/features/communication/config/communicationHubConfig';
import ChatPage from './ChatPage';
import Friends from './Friends';
import { useLogout } from '@/hooks/useLogout';

export default function CommunicationHub() {
  const handleLogout = useLogout('Communication');
  const location = useLocation();
  const { t } = useTranslation();

  const currentItem = findCommunicationNavItem(location.pathname);

  const activeTab = useMemo(() => {
    if (currentItem) {
      return t(currentItem.labelKey);
    }
    return t('Communication.hub.direct');
  }, [currentItem, t]);

  const activeDescription = currentItem ? t(currentItem.descKey) : undefined;

  useEffect(() => {
    const from = (location.state as { from?: string } | null)?.from;
    persistCommunicationEntryReferrer(from);
  }, [location.state]);

  return (
    <CommunicationLayout
      activeTab={activeTab}
      activeDescription={activeDescription}
      logout={() => void handleLogout()}
    >
      <NestedRouteTransition>
        <Routes>
          <Route index element={<Navigate to='direct' replace />} />
          <Route path='direct' element={<ChatPage />} />
          <Route path='chats' element={<Navigate to={COMMUNICATION_ROUTES.direct} replace />} />
          <Route path='teacher' element={<Navigate to={COMMUNICATION_ROUTES.direct} replace />} />
          <Route path='topics' element={<Navigate to={COMMUNICATION_ROUTES.direct} replace />} />
          <Route path='theory' element={<Navigate to={COMMUNICATION_ROUTES.direct} replace />} />
          <Route path='friends' element={<Friends />} />
          <Route path='*' element={<Navigate to='direct' replace />} />
        </Routes>
      </NestedRouteTransition>
    </CommunicationLayout>
  );
}
