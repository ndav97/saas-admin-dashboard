import { Bell, LogOut, Menu, Search, Settings, UserRound } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router';

import type { UserRole } from '@/entities/user/types';
import { useSettings } from '@/features/settings/hooks/useSettings';
import { Avatar, Badge, Button, Input } from '@/shared/ui';

type AppHeaderProps = {
  onOpenNavigation: () => void;
};

const fallbackProfile = {
  name: 'Natalia Silva',
  role: 'admin' as const,
};

const roleLabels: Record<UserRole, string> = {
  admin: 'Administradora',
  manager: 'Manager',
  viewer: 'Visualizadora',
};

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? '')
    .join('');
}

export function AppHeader({ onOpenNavigation }: AppHeaderProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const settingsQuery = useSettings();
  const profile = settingsQuery.data?.profile ?? fallbackProfile;
  const roleLabel = roleLabels[profile.role];

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      const isTyping = ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);

      if (event.key === '/' && !isTyping) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    }

    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-border bg-card/95 px-4 backdrop-blur md:gap-3 md:px-6">
      <Button
        aria-label="Abrir navegacion"
        className="lg:hidden"
        onClick={onOpenNavigation}
        size="icon"
        variant="ghost"
      >
        <Menu aria-hidden="true" className="h-5 w-5" />
      </Button>

      <form
        className="relative min-w-0 flex-1 sm:max-w-md"
        onSubmit={(event) => event.preventDefault()}
        role="search"
      >
        <label className="sr-only" htmlFor="global-search">
          Buscar en el dashboard
        </label>
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          className="bg-muted/55 pl-9 pr-10 shadow-none"
          id="global-search"
          placeholder="Buscar..."
          ref={searchInputRef}
          type="search"
        />
        <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-border bg-card px-1.5 py-0.5 text-[10px] text-muted-foreground sm:block">
          /
        </kbd>
      </form>

      <div className="ml-auto flex shrink-0 items-center gap-1 md:gap-2">
        <details className="group relative">
          <summary className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-md outline-none transition hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-primary/35 [&::-webkit-details-marker]:hidden">
            <span className="sr-only">Notificaciones</span>
            <Bell aria-hidden="true" className="h-5 w-5" />
            <span className="absolute right-2.5 top-2 h-2 w-2 rounded-full border-2 border-card bg-destructive" />
          </summary>
          <div className="absolute right-0 top-12 w-[min(21rem,calc(100vw-2rem))] rounded-md border border-border bg-card p-2 shadow-lg">
            <div className="flex items-center justify-between px-2 py-2">
              <p className="text-sm font-semibold">Notificaciones</p>
              <Badge tone="info">3 nuevas</Badge>
            </div>
            <div className="border-t border-border px-2 py-3">
              <p className="text-sm font-medium">Pago recibido</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Acme Corp pago la factura #1048.
              </p>
            </div>
            <div className="border-t border-border px-2 py-3">
              <p className="text-sm font-medium">Nuevo cliente</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Northstar se unio al plan Growth.
              </p>
            </div>
          </div>
        </details>

        <details className="group relative">
          <summary className="flex h-11 cursor-pointer list-none items-center gap-2 rounded-md px-1.5 outline-none transition hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-primary/35 md:gap-3 md:px-2 [&::-webkit-details-marker]:hidden">
            <Avatar alt={profile.name} fallback={getInitials(profile.name)} size="sm" />
            <span className="hidden w-36 min-w-0 text-left sm:block">
              <span className="block truncate text-sm font-medium leading-4">
                {profile.name}
              </span>
              <span className="block truncate text-xs leading-4 text-muted-foreground">
                {roleLabel}
              </span>
            </span>
          </summary>
          <div className="absolute right-0 top-12 w-52 rounded-md border border-border bg-card p-1.5 shadow-lg">
            <div className="border-b border-border px-2 py-2 sm:hidden">
              <p className="truncate text-sm font-medium">{profile.name}</p>
              <p className="truncate text-xs text-muted-foreground">{roleLabel}</p>
            </div>
            <Link
              className="flex h-9 items-center gap-2 rounded px-2 text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/30"
              to="/app/settings"
            >
              <UserRound aria-hidden="true" className="h-4 w-4" />
              Mi perfil
            </Link>
            <Link
              className="flex h-9 items-center gap-2 rounded px-2 text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/30"
              to="/app/settings"
            >
              <Settings aria-hidden="true" className="h-4 w-4" />
              Configuracion
            </Link>
            <Link
              className="flex h-9 items-center gap-2 rounded px-2 text-sm text-destructive outline-none hover:bg-destructive/10 focus-visible:ring-2 focus-visible:ring-destructive/30"
              to="/login"
            >
              <LogOut aria-hidden="true" className="h-4 w-4" />
              Cerrar sesion
            </Link>
          </div>
        </details>
      </div>
    </header>
  );
}
