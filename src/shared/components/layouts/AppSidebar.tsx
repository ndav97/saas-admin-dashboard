import { Building2, HelpCircle, Sparkles } from 'lucide-react';
import { NavLink } from 'react-router';

import { navigationItems } from '@/app/config/navigation';
import { cn } from '@/shared/lib/cn';

type AppSidebarProps = {
  onNavigate?: () => void;
};

export function AppSidebar({ onNavigate }: AppSidebarProps) {
  return (
    <div className="flex h-full flex-col bg-card">
      <div className="flex h-16 shrink-0 items-center border-b border-border px-5">
        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-sm font-bold text-primary-foreground">
          N
        </span>
        <span className="ml-3 text-base font-semibold">Nimbus</span>
        <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground">
          Pro
        </span>
      </div>

      <div className="px-4 py-4">
        <div className="flex h-12 items-center gap-3 rounded-md border border-border px-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-foreground text-background">
            <Building2 aria-hidden="true" className="h-4 w-4" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">Acme Studio</span>
            <span className="block text-xs text-muted-foreground">Espacio de trabajo</span>
          </span>
        </div>
      </div>

      <nav aria-label="Navegacion principal" className="flex-1 space-y-1 overflow-y-auto px-3">
        <p className="px-3 pb-2 pt-1 text-[11px] font-semibold uppercase text-muted-foreground">
          Menu
        </p>
        {navigationItems.map((item) => (
          <NavLink
            key={item.href}
            className={({ isActive }) =>
              cn(
                'relative flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium text-muted-foreground outline-none transition hover:bg-muted/75 hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/30',
                isActive &&
                  'bg-primary/10 text-primary before:absolute before:-left-3 before:h-5 before:w-0.5 before:rounded-r before:bg-primary hover:bg-primary/10 hover:text-primary',
              )
            }
            onClick={onNavigate}
            to={item.href}
          >
            <item.icon aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
            <span className="truncate">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="mx-3 mb-3 rounded-md border border-border bg-background p-3">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Sparkles aria-hidden="true" className="h-4 w-4 text-warning-foreground" />
          Plan Growth
        </div>
        <div
          aria-label="Almacenamiento usado: 68%"
          aria-valuemax={100}
          aria-valuemin={0}
          aria-valuenow={68}
          className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"
          role="progressbar"
        >
          <div className="h-full w-[68%] rounded-full bg-primary" />
        </div>
        <div className="mt-2 flex justify-between text-xs text-muted-foreground">
          <span>68 GB usados</span>
          <span>100 GB</span>
        </div>
      </div>

      <div className="border-t border-border p-3">
        <a
          className="flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium text-muted-foreground outline-none transition hover:bg-muted/75 hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/30"
          href="mailto:soporte@nimbus.app"
        >
          <HelpCircle aria-hidden="true" className="h-[18px] w-[18px]" />
          Centro de ayuda
        </a>
      </div>
    </div>
  );
}
