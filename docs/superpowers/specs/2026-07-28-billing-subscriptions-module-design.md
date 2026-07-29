# Modulos de Billing y Suscripciones - Especificacion de Diseno

## Objetivo

Construir dos modulos operativos y relacionados para el dashboard SaaS: Suscripciones y Facturacion. Ambos deben permitir consultar el estado comercial de cada cliente, restaurar filtros y seleccion desde la URL, ejecutar mutaciones simuladas sin recargar la aplicacion y reflejar sus efectos en el dashboard.

## Alcance

### Suscripciones

- Resumen con suscripciones activas, en prueba, pausadas y canceladas.
- Listado paginado con busqueda por cliente, email o empresa.
- Filtros por estado y plan.
- Detalle navegable en panel lateral.
- Edicion de plan, estado y numero de asientos.
- Estados de carga, error, vacio y sin resultados.

### Facturacion

- Resumen con ingresos cobrados, saldo pendiente, saldo vencido y tasa de cobro.
- Listado paginado con busqueda por factura, cliente, email o empresa.
- Filtros por estado.
- Detalle navegable en panel lateral.
- Registro simulado del pago de facturas pendientes o vencidas, con confirmacion.
- Estados de carga, error, vacio y sin resultados.

### Fuera de alcance

- Pasarelas de pago o integraciones externas.
- Metodos de pago y datos bancarios.
- Creacion, eliminacion, anulacion o reembolso de facturas.
- Creacion o eliminacion de suscripciones.
- Exportacion, acciones masivas e historial de auditoria.
- Prorrateos, impuestos y multiples monedas.

## Arquitectura

Cada modulo conserva sus propios limites dentro de `src/features`:

- `subscriptions/api`, `hooks`, `lib`, `components` y `pages`.
- `billing/api`, `hooks`, `lib`, `components` y `pages`.

Los tipos centrales permanecen en `src/entities/subscription` y `src/entities/invoice`. Los componentes de presentacion reciben datos y callbacks por props; no conocen `fetch`, MSW ni React Router. Las paginas coordinan estado navegable, queries y paneles.

Los modulos reutilizan el design system existente, especialmente `Button`, `Card`, `Badge`, `Drawer`, `Input`, `Select`, `Field`, `Skeleton` y `PageHeader`. La paginacion y los patrones de estados siguen la experiencia del modulo Customers, sin introducir una abstraccion compartida hasta que la duplicacion sea estable y significativa.

## Modelo de Dominio

### Suscripcion

Se conserva el modelo actual:

- `id`.
- `customerId`.
- `plan`: `starter`, `growth` o `enterprise`.
- `status`: `active`, `trialing`, `paused` o `canceled`.
- `seats`: entero entre 1 y 500.
- `renewsAt`.

Una respuesta de suscripcion incluye tambien el cliente relacionado para evitar joins en componentes. El API devuelve un `SubscriptionRecord` compuesto por `{ subscription, customer }`.

Al cambiar el plan, el mock sincroniza `customer.plan` para mantener coherencia con Customers y la distribucion del dashboard. El estado de cuenta del cliente no cambia al pausar o cancelar una suscripcion: ambos conceptos representan ciclos de vida distintos.

### Factura

Se conserva el modelo actual:

- `id`.
- `customerId`.
- `amount` expresado en unidades monetarias completas.
- `currency`: `USD`.
- `status`: `paid`, `pending` u `overdue`.
- `issuedAt` y `dueAt`.

Una respuesta de factura incluye el cliente relacionado mediante `InvoiceRecord` compuesto por `{ invoice, customer }`.

## Rutas y Estado Navegable

### Suscripciones

- `/app/subscriptions`.
- `/app/subscriptions/:subscriptionId`.

Query params:

- `search`: valor inicial vacio.
- `status`: estado valido o ausente.
- `plan`: plan valido o ausente.
- `page`: entero positivo; valor inicial `1`.
- `pageSize`: `5`, `10` o `20`; valor inicial `10`.

### Facturacion

- `/app/billing`.
- `/app/billing/:invoiceId`.

Query params:

- `search`: valor inicial vacio.
- `status`: `paid`, `pending`, `overdue` o ausente.
- `page`: entero positivo; valor inicial `1`.
- `pageSize`: `5`, `10` o `20`; valor inicial `10`.

Los parametros invalidos vuelven a sus valores iniciales. Cambiar busqueda, filtros o tamano reinicia la pagina. La busqueda actualiza la URL con debounce de 300 ms. Abrir y cerrar un detalle conserva los query params, y atras/adelante restaura panel y controles.

## API Mock

### Suscripciones

- `GET /api/subscriptions/summary`: conteos por estado.
- `GET /api/subscriptions`: busqueda, filtros y paginacion.
- `GET /api/subscriptions/:subscriptionId`: detalle relacionado con cliente.
- `PATCH /api/subscriptions/:subscriptionId`: actualiza plan, estado y asientos.

El `PATCH` valida con Zod y responde `422` con errores por campo. Un id inexistente responde `404`.

### Facturacion

- `GET /api/billing/summary`: resumen financiero de todas las facturas.
- `GET /api/invoices`: busqueda, filtro y paginacion.
- `GET /api/invoices/:invoiceId`: detalle relacionado con cliente.
- `POST /api/invoices/:invoiceId/pay`: marca como pagada una factura pendiente o vencida.

Registrar nuevamente una factura pagada responde `409`. Un id inexistente responde `404`.

## React Query y Flujo de Datos

Claves de suscripciones:

- `['subscriptions', 'summary']`.
- `['subscriptions', 'list', params]`.
- `['subscriptions', 'detail', subscriptionId]`.

Claves de facturacion:

- `['billing', 'summary']`.
- `['billing', 'invoices', params]`.
- `['billing', 'invoice', invoiceId]`.

Los listados conservan datos previos durante cambios de pagina. Las mutaciones no son optimistas. Al editar una suscripcion se actualiza el detalle e invalidan listas de suscripciones, clientes y dashboard. Al registrar un pago se actualiza el detalle e invalidan facturas, resumen financiero y dashboard.

El MRR del dashboard se calcula desde suscripciones activas para que pausas y cancelaciones tengan efecto. La metrica de clientes activos sigue usando el estado de cuenta del cliente.

## Pantalla de Suscripciones

El encabezado muestra `Suscripciones`, total de registros y ninguna accion primaria, porque crear suscripciones queda fuera de alcance.

Una banda de cuatro metricas muestra Activas, En prueba, Pausadas y Canceladas. La toolbar contiene busqueda, filtros de estado y plan, y limpieza condicional.

En escritorio, la tabla muestra:

- Cliente: avatar, nombre y email.
- Plan.
- Estado.
- Asientos.
- Proxima renovacion.
- Accion para ver detalle.

En movil se usa una lista compacta sin scroll horizontal. La fila y la accion explicita abren `/app/subscriptions/:subscriptionId`.

El panel de detalle presenta cliente, empresa, plan, estado, asientos y renovacion. `Editar suscripcion` cambia a un formulario dentro del mismo panel. Cancelar vuelve al detalle; guardar confirma la actualizacion dentro del panel.

## Pantalla de Facturacion

El encabezado muestra `Facturacion` y el total de facturas. Una banda financiera contiene:

- Cobrado: suma de facturas pagadas.
- Por cobrar: suma de pendientes y vencidas.
- Vencido: suma de vencidas.
- Tasa de cobro: porcentaje cobrado sobre el importe total.

La toolbar contiene busqueda, filtro por estado y limpieza condicional.

En escritorio, la tabla muestra:

- Factura.
- Cliente y empresa.
- Importe.
- Estado.
- Emision.
- Vencimiento.
- Accion para ver detalle.

En movil se usa una lista compacta con los mismos datos prioritarios. La fila y la accion explicita abren `/app/billing/:invoiceId`.

El panel detalla identidad de factura y cliente, importe, estado y fechas. Para facturas pendientes o vencidas, `Registrar pago` abre una confirmacion dentro del panel con importe y cliente. Confirmar ejecuta la mutacion; cancelar vuelve al detalle. Una factura pagada muestra confirmacion y ya no expone la accion.

## Validacion y Errores

El formulario de suscripcion usa React Hook Form y Zod:

- Plan requerido y valido.
- Estado requerido y valido.
- Asientos entero entre 1 y 500.

Los errores locales aparecen junto al campo. Los errores `422` se mapean por campo y los errores generales aparecen en una region `role="alert"` sin perder valores. Los botones indican progreso y bloquean envios duplicados.

Los listados y detalles incluyen reintento contextual. Los `404` muestran un estado no encontrado y cierre. El `409` de pago muestra un mensaje dentro del panel y fuerza una recarga del detalle para reconciliar estado.

## Estados Asincronos

- Skeleton inicial con geometria equivalente a metricas, toolbar, listado y paginacion.
- Filas previas durante paginacion o filtros, con `aria-busy`.
- Error de listado con `Reintentar`.
- Estado vacio global.
- Estado sin resultados con `Limpiar filtros`.
- Skeleton de detalle dentro del panel.
- Confirmaciones de actualizacion y pago dentro del panel.

## Accesibilidad y Responsive

- Formularios y filtros tienen etiquetas asociadas.
- Iconos decorativos usan `aria-hidden`.
- Botones de icono tienen `aria-label` y `title`.
- Tabla y lista movil no aparecen simultaneamente para tecnologia asistiva.
- `Drawer` conserva foco, Escape, overlay e inertizacion nativa mediante `dialog`.
- Estados de carga usan `role="status"`; errores, `role="alert"`.
- Importes se expresan con texto completo para lectores de pantalla.
- Ningun contenido desborda desde 320 px.

## Pruebas

### Unitarias

- Lectura, normalizacion y escritura de query params.
- Formatos monetarios, fechas, planes y estados.
- Schema de edicion de suscripcion.
- Calculo de metricas financieras y de suscripciones.

### Componentes

- Toolbars, filtros y limpieza.
- Tablas de escritorio y listas moviles.
- Paginacion y limites.
- Formulario de suscripcion y errores de API.
- Detalles, confirmacion de pago y estados asincronos.

### Integracion

- Carga, busqueda, filtros y paginacion desde MSW.
- Restauracion completa desde URL.
- Navegacion de detalle con historial.
- Edicion de suscripcion y sincronizacion del plan del cliente.
- Registro de pago e invalidacion de facturacion y dashboard.
- Reintentos, `404`, `409` y persistencia de formulario ante `422`.

## Criterios de Aceptacion

- Ambas paginas son operativas y restaurables desde URL.
- Los listados son responsive y utilizables desde 320 px.
- Editar una suscripcion actualiza detalle, listado, cliente y dashboard sin recarga manual.
- Registrar un pago actualiza factura, metricas y dashboard sin recarga manual.
- Todos los estados asincronos y errores tienen una salida clara.
- No se incluyen operaciones financieras reales ni funciones fuera de alcance.
- `npm test -- --run --maxWorkers=1`, `npm run lint`, `npm run typecheck` y `npm run build` terminan con codigo 0.
- La documentacion y el codigo se registran juntos en un unico commit local. No se realiza push.
