import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router';

import { AppHeader } from '@/shared/components/layouts/AppHeader';
import { AppSidebar } from '@/shared/components/layouts/AppSidebar';
import { Button } from '@/shared/ui';

export function AppLayout() {
  const [isNavigationOpen, setIsNavigationOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setIsNavigationOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isNavigationOpen) return;

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsNavigationOpen(false);
    }

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', closeOnEscape);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [isNavigationOpen]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        className="fixed left-4 top-3 z-[70] -translate-y-20 rounded-md bg-foreground px-3 py-2 text-sm font-medium text-background transition focus:translate-y-0"
        href="#main-content"
      >
        Saltar al contenido
      </a>

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-border lg:block">
        <AppSidebar />
      </aside>

      {isNavigationOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            aria-label="Cerrar navegacion"
            className="absolute inset-0 bg-foreground/35 backdrop-blur-sm"
            onClick={() => setIsNavigationOpen(false)}
            type="button"
          />
          <aside
            aria-label="Navegacion movil"
            aria-modal="true"
            className="relative h-full w-[min(82vw,280px)] border-r border-border shadow-2xl"
            role="dialog"
          >
            <AppSidebar onNavigate={() => setIsNavigationOpen(false)} />
            <Button
              aria-label="Cerrar navegacion"
              className="absolute right-3 top-3"
              onClick={() => setIsNavigationOpen(false)}
              size="icon"
              variant="ghost"
            >
              <X aria-hidden="true" className="h-5 w-5" />
            </Button>
          </aside>
        </div>
      ) : null}

      <div className="min-w-0 lg:pl-64">
        <AppHeader onOpenNavigation={() => setIsNavigationOpen(true)} />
        <main
          className="mx-auto w-full max-w-[1480px] px-4 py-6 md:px-6 md:py-8 xl:px-8"
          id="main-content"
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
