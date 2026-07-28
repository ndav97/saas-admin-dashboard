import {
  BarChart3,
  CreditCard,
  LayoutDashboard,
  Settings,
  Users,
  WalletCards,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type NavigationItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

export const navigationItems: NavigationItem[] = [
  { label: 'Dashboard', href: '/app/dashboard', icon: LayoutDashboard },
  { label: 'Clientes', href: '/app/customers', icon: Users },
  { label: 'Suscripciones', href: '/app/subscriptions', icon: WalletCards },
  { label: 'Facturacion', href: '/app/billing', icon: CreditCard },
  { label: 'Reportes', href: '/app/reports', icon: BarChart3 },
  { label: 'Configuracion', href: '/app/settings', icon: Settings },
];
