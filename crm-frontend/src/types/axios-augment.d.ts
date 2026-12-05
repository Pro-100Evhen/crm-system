import 'axios';

declare module 'axios' {
  interface AxiosRequestConfig {
    /** Якщо true — response interceptor не показує toast на 403 (обробка в компоненті). */
    skip403Notify?: boolean;
    metadata?: {
      startTime?: number;
    };
  }
}
