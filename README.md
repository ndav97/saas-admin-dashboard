# SaaS Admin Dashboard

Dashboard administrativo para un producto SaaS ficticio. El objetivo del proyecto es demostrar arquitectura frontend limpia, UI profesional, manejo de datos, formularios, tablas, graficas, testing y accesibilidad con React.

## Stack

- React + TypeScript
- Vite
- React Router
- TanStack Query
- TanStack Table
- React Hook Form + Zod
- Zustand
- Recharts
- Tailwind CSS
- MSW
- Vitest + Testing Library
- ESLint + Prettier

## Estructura

```txt
src/
  app/          Configuracion global, providers y router
  entities/     Tipos centrales del dominio
  features/     Modulos funcionales por area del dashboard
  services/     API client, query client y mocks
  shared/       UI, layouts, hooks y utilidades reutilizables
  styles/       Estilos globales y tokens
  tests/        Configuracion de tests
```

## Scripts

```bash
npm run dev
npm run typecheck
npm run lint
npm test -- --run
npm run build
npm audit
```

## Design system

Los componentes base viven en `src/shared/ui` y se consumen desde su archivo `index.ts`. Incluye botones, campos de formulario, tarjetas, badges, avatar, skeleton, control segmentado y encabezado de pagina. Los estilos dependen de tokens semanticos definidos en `src/styles/globals.css` y extendidos en Tailwind.

## API mock

MSW intercepta las peticiones `/api` durante el desarrollo. La API simulada incluye resumen del dashboard, clientes con busqueda, filtros y paginacion, suscripciones y facturas. Los endpoints de escritura validan sus entradas y usan un formato de error comun.

| Metodo | Endpoint | Funcion |
| --- | --- | --- |
| `GET` | `/api/dashboard` | Metricas y series del dashboard |
| `GET` | `/api/settings` | Perfil y preferencias actuales |
| `PATCH` | `/api/settings/profile` | Actualizacion del perfil editable |
| `PATCH` | `/api/settings/preferences` | Reemplazo de preferencias de trabajo |
| `GET` | `/api/reports` | Resumen agregado por periodo (`period=3m|6m|12m`) y plan opcional (`plan=starter|growth|enterprise`) |
| `GET/POST` | `/api/customers` | Listado y alta de clientes |
| `GET/PATCH` | `/api/customers/:id` | Detalle y edicion de cliente |
| `GET` | `/api/subscriptions/summary` | Totales de suscripciones por estado |
| `GET` | `/api/subscriptions` | Busqueda, filtros y paginacion de suscripciones |
| `GET/PATCH` | `/api/subscriptions/:id` | Detalle y edicion de suscripcion |
| `GET` | `/api/billing/summary` | Metricas financieras de facturacion |
| `GET` | `/api/invoices` | Busqueda, filtros y paginacion de facturas |
| `GET` | `/api/invoices/:id` | Detalle de factura y cliente relacionado |
| `POST` | `/api/invoices/:id/pay` | Registro simulado de pago |

## Estado Actual

Fase 9 completada: modulo de Settings con Perfil editable, Tema persistente (claro, oscuro o sistema) y Preferencias de trabajo respaldadas por la API mock.
