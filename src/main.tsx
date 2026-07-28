import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';

import { AppProviders } from '@/app/providers/AppProviders';
import { router } from '@/app/router/router';
import '@/styles/globals.css';

async function bootstrap() {
  if (import.meta.env.DEV) {
    const { enableMocking } = await import('@/services/mocks/browser');
    await enableMocking();
  }

  createRoot(document.getElementById('root') as HTMLElement).render(
    <StrictMode>
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    </StrictMode>,
  );
}

void bootstrap();
