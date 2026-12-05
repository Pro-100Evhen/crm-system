declare module 'laravel-echo' {
  import type { Channel } from 'laravel-echo/dist/channel';

  export interface EchoChannel extends Channel {
    listen(event: string, callback: (payload: unknown) => void): EchoChannel;
    stopListening(event: string): EchoChannel;
  }

  export default class Echo {
    constructor(options: Record<string, unknown>);
    private(channel: string): EchoChannel;
    leave(channel: string): void;
  }
}

declare module 'pusher-js' {
  export default class Pusher {
    constructor(key: string, options?: Record<string, unknown>);
  }
}
