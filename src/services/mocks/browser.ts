import { setupWorker } from 'msw/browser';

import { handlers } from '@/services/mocks/handlers';

const worker = setupWorker(...handlers);

export async function enableMocking() {
  return worker.start({
    onUnhandledRequest: 'bypass',
    serviceWorker: {
      url: '/mockServiceWorker.js',
    },
  });
}
