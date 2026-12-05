import axios from 'axios';
import { getApiErrorMessage } from './parseApiError';

/**
 * 403 при доступі до чату, коли користувач вийшов з чату (pivot left_at).
 */
export function isChatLeftForbiddenError(error: unknown): boolean {
  if (!axios.isAxiosError(error) || error.response?.status !== 403) {
    return false;
  }
  const msg = getApiErrorMessage(error, '').toLowerCase();
  return (
    msg.includes('покинули') ||
    msg.includes('вернитесь') ||
    msg.includes('поверніться') ||
    msg.includes('left the chat')
  );
}
