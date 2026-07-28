import { setupWorker } from 'msw/browser';

import { handlers } from '@/services/mocks/handlers';

export const worker = setupWorker(...handlers);
