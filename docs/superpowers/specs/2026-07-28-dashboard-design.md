# Diseno del dashboard principal

## Objetivo

Construir un dashboard SaaS equilibrado que permita comprender rapidamente el estado del negocio y consultar actividad reciente. La pantalla debe combinar indicadores ejecutivos con informacion operativa sin introducir funcionalidades de otros modulos.

## Alcance

La fase incluye:

- Resumen de MRR, clientes activos, churn e ingresos pendientes.
- Grafico de ingresos frente al objetivo.
- Distribucion de clientes por plan.
- Listado de clientes recientes.
- Selector de periodo de 3 meses, 6 meses o toda la serie disponible.
- Exportacion CSV de la serie visible.
- Estados de carga, error y reintento.
- Diseno responsive para movil, tablet y escritorio.

Quedan fuera de esta fase:

- Edicion de clientes o suscripciones.
- Filtros persistentes o sincronizados con la URL.
- Comparacion con periodos personalizados.
- Nuevos endpoints o persistencia en servidor.
- Exportacion a PDF o imagen.

## Arquitectura

`DashboardPage` actua como orquestador de la consulta y el periodo seleccionado. La comunicacion con `/api/dashboard` se encapsula en `dashboardApi`, mientras `useDashboardSummary` gestiona cache, reintentos y estados asincronos mediante TanStack Query.

La presentacion se divide en componentes pequenos y orientados a una unica responsabilidad:

- `MetricCard`: muestra una metrica, variacion y contexto.
- `RevenueChart`: presenta ingresos y objetivo para el periodo visible.
- `PlanDistribution`: compara el numero de clientes por plan.
- `RecentCustomers`: muestra los clientes creados recientemente.
- `DashboardSkeleton`: conserva la geometria de la pantalla durante la carga.
- `DashboardError`: informa el fallo y expone el reintento.
- `exportDashboardCsv`: serializa y descarga los puntos visibles.

Los componentes reciben datos por props. Ningun componente visual conoce MSW, rutas HTTP ni TanStack Query.

## Composicion visual

El encabezado contiene el titulo `Resumen del negocio`, la fecha de actualizacion, un control segmentado con `3 meses`, `6 meses` y `Todo`, y un boton de exportacion CSV.

La primera franja contiene cuatro tarjetas compactas de metricas. En escritorio, la segunda franja usa una reticula de tres columnas: el grafico ocupa dos y la distribucion de planes ocupa una. Los clientes recientes ocupan todo el ancho en la tercera franja.

En movil, las metricas usan dos columnas cuando el ancho lo permite y el resto del contenido pasa a una sola columna. Los clientes se muestran en una variante compacta para evitar desbordamiento horizontal.

## Flujo de datos

1. La pagina solicita `DashboardSummary` mediante `useDashboardSummary`.
2. TanStack Query conserva la respuesta durante un minuto y evita recargas al recuperar el foco.
3. El periodo seleccionado filtra localmente la serie historica entregada por la API.
4. El grafico y la exportacion consumen la misma serie filtrada.
5. Las metricas, la distribucion y los clientes recientes usan la respuesta completa.

El periodo inicial es `6 meses`. `3 meses` toma los ultimos tres puntos y `Todo` utiliza todos los puntos disponibles. El contrato de `/api/dashboard` no cambia, pero sus datos simulados se amplian a doce meses para que las tres opciones produzcan resultados distintos.

## Exportacion CSV

El boton descarga un archivo llamado `nimbus-dashboard-YYYY-MM-DD.csv`. El archivo contiene las columnas `Mes`, `Ingresos` y `Objetivo`, usando exactamente el periodo visible. La generacion se realiza en el navegador mediante `Blob` y una URL temporal, sin agregar dependencias.

## Estados y errores

- Carga: skeletons con dimensiones equivalentes al contenido final.
- Error: mensaje conciso, accion `Reintentar` y ningun dato parcial enganoso.
- Datos vacios: mensaje contextual dentro del modulo afectado.
- Exportacion sin puntos visibles: boton deshabilitado.

Los valores monetarios se presentan en USD con formato local `es-PE`. Los porcentajes conservan un decimal cuando sea necesario.

## Accesibilidad

- Titulos y regiones mantienen una jerarquia semantica.
- El selector de periodo expone el estado seleccionado mediante `aria-pressed`.
- El grafico incluye un resumen textual accesible y no depende solo del color.
- Las variaciones positivas y negativas incluyen texto o icono con etiqueta.
- Los controles mantienen foco visible y areas tactiles de al menos 40 px.
- Se respeta `prefers-reduced-motion` mediante los estilos globales existentes.

## Estrategia de pruebas

La implementacion seguira TDD. Las pruebas de integracion de `DashboardPage` verificaran carga, renderizado, error con reintento y cambio de periodo. Las pruebas unitarias cubriran el filtrado de series, el formato de valores y la generacion del CSV.

Los criterios de aceptacion son:

- Los datos mostrados proceden de `/api/dashboard`.
- Los tres periodos actualizan la serie visible correctamente.
- El CSV refleja el periodo seleccionado.
- Los estados de carga y error no alteran el layout de forma abrupta.
- La pantalla permanece legible desde 320 px hasta escritorio ancho.
- TypeScript, lint, pruebas y build terminan sin errores.
