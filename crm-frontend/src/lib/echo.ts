import Echo from 'laravel-echo';
import Pusher from 'pusher-js';
import { API_BASE_URL, ECHO_CONFIG } from '@/config/env';
import { api, getApiAuthHeaders } from '@/lib/http/client';

declare global {
  interface Window {
    Pusher: typeof Pusher;
    Echo?: InstanceType<typeof Echo>;
  }
}

window.Pusher = Pusher;

const useTls = ECHO_CONFIG.scheme === 'https';

export const echo = new Echo({
  broadcaster: 'pusher',
  key: ECHO_CONFIG.key,
  cluster: ECHO_CONFIG.cluster,
  wsHost: ECHO_CONFIG.host,
  wsPort: ECHO_CONFIG.port,
  wssPort: ECHO_CONFIG.port,
  forceTLS: useTls,
  encrypted: useTls,
  disableStats: true,
  enabledTransports: ['ws', 'wss'],
  authEndpoint: `${API_BASE_URL}/api/broadcasting/auth`,
  authorizer: (channel: { name: string }) => ({
    authorize: (socketId: string, callback: (error: Error | null, data?: unknown) => void) => {
      api
        .post(
          '/api/broadcasting/auth',
          {
            socket_id: socketId,
            channel_name: channel.name,
          },
          { headers: getApiAuthHeaders() },
        )
        .then((response) => callback(null, response.data))
        .catch((error: Error) => callback(error));
    },
  }),
});

window.Echo = echo;

export default echo;
