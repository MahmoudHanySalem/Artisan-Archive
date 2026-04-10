import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

declare global {
  interface Window {
    Pusher: typeof Pusher;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Echo: Echo<any>;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let echo: Echo<any> | null = null;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getEcho(): Echo<any> {
  if (echo) return echo;

  if (typeof window === 'undefined') {
    throw new Error('Echo can only be used on the client side');
  }

  window.Pusher = Pusher;

  const token = localStorage.getItem('auth_token');

  echo = new Echo({
    broadcaster: 'reverb',
    key: process.env.NEXT_PUBLIC_REVERB_APP_KEY!,
    wsHost: process.env.NEXT_PUBLIC_REVERB_HOST ?? 'localhost',
    wsPort: parseInt(process.env.NEXT_PUBLIC_REVERB_PORT ?? '8080'),
    wssPort: parseInt(process.env.NEXT_PUBLIC_REVERB_PORT ?? '8080'),
    forceTLS: false,
    enabledTransports: ['ws'],
    authEndpoint: 'http://localhost:8000/broadcasting/auth',
    auth: {
      headers: {
        Authorization: token ? `Bearer ${token}` : '',
        Accept: 'application/json',
      },
    },
  });

  window.Echo = echo;
  return echo;
}

export function disconnectEcho(): void {
  if (echo) {
    echo.disconnect();
    echo = null;
  }
}
