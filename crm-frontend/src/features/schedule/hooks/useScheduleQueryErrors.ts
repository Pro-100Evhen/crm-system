import { useEffect } from 'react';
import { getApiErrorMessage, logError } from '@/errors';
import { notify } from '@/utils/notify';

interface QueryErrorState {
  isError: boolean;
  error: unknown;
}

export function useScheduleQueryErrors(
  { isError, error }: QueryErrorState,
  logMessage: string,
  notifyMessage: string,
) {
  useEffect(() => {
    if (!isError || !error) {
      return;
    }
    logError('Schedule', logMessage, error);
    notify(getApiErrorMessage(error, notifyMessage), 'error');
  }, [isError, error, logMessage, notifyMessage]);
}
