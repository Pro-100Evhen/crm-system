import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import App from '@/app/App';
import { queryClient } from '@/config/queryClient';
import '@/i18n';
import '@/styles/index.css';
import { createLogger } from '@/lib/logger';
import { installGlobalErrorHandlers } from '@/lib/globalErrorHandlers';

const appLog = createLogger('App');

if (import.meta.env.DEV) {
  installGlobalErrorHandlers();
  appLog.info('frontend boot', {
    note: 'structured logs → IDE terminal via npm run dev',
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
