# Modulo de Clientes - Especificacion de Diseno

## Objetivo

Construir un modulo operativo de clientes para el dashboard SaaS. La pantalla debe permitir consultar, buscar, filtrar, paginar, crear y editar clientes sin recargar la aplicacion. El detalle seleccionado, los filtros y la paginacion deben poder restaurarse desde la URL.

## Alcance

Incluido en esta fase:

- Listado paginado de clientes.
- Busqueda por nombre, email o empresa.
- Filtros por estado y plan.
- Selector de tamano de pagina.
- Detalle navegable en panel lateral.
- Alta de clientes.
- Edicion de clientes existentes.
- Estados de carga, error, vacio y sin resultados.
- Experiencia responsive desde 320 px.

Fuera de alcance:

- Eliminacion de clientes.
- Seleccion y acciones masivas.
- Exportacion CSV.
- Historial de actividad.
- Facturas o suscripciones dentro del detalle.

## Arquitectura

El modulo vive en `src/features/customers` y mantiene separadas las responsabilidades:

- `api/`: acceso tipado a `GET`, `POST` y `PATCH` de clientes.
- `hooks/`: queries y mutations de React Query.
- `lib/`: schemas Zod, parametros de URL, formatos y presentacion del dominio.
- `components/`: toolbar, listado, paginacion, panel, detalle y formulario.
- `pages/`: composicion y coordinacion de la pantalla.

`CustomersPage` solo orquesta estado navegable, queries y composicion. Los componentes visuales reciben datos y callbacks por props. Ningun componente de presentacion conoce `fetch` ni MSW.

## Rutas Y Estado Navegable

Se soportan estas rutas:

- `/app/customers`: listado sin detalle abierto.
- `/app/customers/:customerId`: mismo listado con el panel de detalle abierto.

Ambas rutas conservan estos query params:

- `search`: texto de busqueda; valor inicial vacio.
- `status`: `active`, `trial`, `canceled` o ausente.
- `plan`: `starter`, `growth`, `enterprise` o ausente.
- `page`: entero positivo; valor inicial `1`.
- `pageSize`: `5`, `10` o `20`; valor inicial `10`.

Los parametros invalidos vuelven a sus valores iniciales. Cambiar busqueda, estado, plan o tamano de pagina restablece `page=1`. Abrir y cerrar el detalle conserva todos los query params. El boton atras del navegador cierra o vuelve a abrir el panel segun el historial.

La busqueda usa un valor local para respuesta inmediata y actualiza la URL despues de 300 ms sin cambios. La navegacion atras o adelante vuelve a sincronizar el campo con la URL.

## Capa De Datos

La API del modulo expone:

- `getCustomers(params): Promise<PaginatedResponse<Customer>>`.
- `getCustomer(customerId): Promise<Customer>`.
- `createCustomer(input): Promise<Customer>`.
- `updateCustomer(customerId, input): Promise<Customer>`.

React Query usa estas claves:

- `['customers', 'list', params]` para listados.
- `['customers', 'detail', customerId]` para detalle.

El listado mantiene los datos anteriores mientras cambia de pagina para evitar saltos de geometria. Las mutaciones no son optimistas: al completar, actualizan el cache del detalle e invalidan listados y `['dashboard', 'summary']`.

Despues de crear, la aplicacion navega al detalle del nuevo cliente conservando filtros y muestra confirmacion dentro del panel. Despues de editar, el panel vuelve al modo detalle y confirma la actualizacion.

## Pantalla Principal

El encabezado contiene:

- Titulo `Clientes`.
- Descripcion con el total devuelto por el API.
- Boton primario `Nuevo cliente` con icono.

La barra de herramientas contiene:

- Busqueda con icono y etiqueta accesible.
- Filtro de estado.
- Filtro de plan.
- Boton `Limpiar filtros`, visible cuando existe algun criterio activo.

En escritorio se muestra una tabla con columnas:

- Cliente: avatar, nombre y email.
- Empresa.
- Plan.
- Estado.
- Alta.
- Accion `Ver detalle`.

La fila completa puede abrir el detalle y la accion explicita sigue disponible para teclado y tecnologia asistiva. Los badges localizan estados como `Activo`, `Prueba` y `Cancelado`.

En movil se muestra una lista compacta sin desplazamiento horizontal. Cada fila incluye avatar, nombre, empresa, plan, estado y una accion accesible para abrir el detalle. El email queda disponible como texto secundario cuando el ancho lo permite.

## Paginacion

La zona inferior muestra:

- Rango visible y total, por ejemplo `1-10 de 42 clientes`.
- Pagina actual y total de paginas.
- Botones anterior y siguiente con iconos y etiquetas accesibles.
- Selector de `5`, `10` o `20` clientes por pagina.

Los botones se deshabilitan en los limites. Si una mutacion o filtro reduce el total y deja la pagina fuera de rango, la pantalla navega a la ultima pagina valida.

## Panel Lateral

Se agregara un `Drawer` reutilizable al design system basado en el elemento nativo `dialog`. Debe incluir:

- Overlay y panel lateral responsive.
- Titulo y descripcion asociados con `aria-labelledby` y `aria-describedby`.
- Cierre por boton, tecla Escape y overlay.
- Gestion de foco nativa al abrir y restauracion al cerrar.
- Bloqueo del contenido posterior mientras esta abierto.

En movil ocupa el ancho disponible. En escritorio usa un ancho estable de hasta 480 px.

El panel soporta:

1. **Detalle:** identidad, contacto, empresa, plan, estado y fecha de alta; incluye `Editar`.
2. **Edicion:** formulario completo con nombre, email, empresa, plan y estado.
3. **Creacion:** formulario con nombre, email, empresa y plan. El API asigna `trial`.

Cerrar el panel de detalle navega a `/app/customers` conservando los query params. Cancelar una edicion vuelve al detalle sin cerrar. Cancelar una creacion cierra el panel.

## Formularios Y Validacion

Los formularios usan React Hook Form, Zod y `@hookform/resolvers`.

Reglas:

- Nombre: minimo 2 caracteres despues de `trim`.
- Email: formato de email valido.
- Empresa: minimo 2 caracteres despues de `trim`.
- Plan: `starter`, `growth` o `enterprise`.
- Estado en edicion: `active`, `trial` o `canceled`.

Los errores locales aparecen junto al campo antes de enviar. Los errores `422` del API se mapean por campo cuando contienen `details`. Un error general aparece en una region `role="alert"` y no borra los valores escritos. El boton de guardado indica progreso y evita envios duplicados.

## Estados Asincronos

- **Carga inicial:** skeleton que conserva encabezado, toolbar, filas y paginacion.
- **Cambio de pagina o filtros:** se conservan filas previas con indicador discreto de actualizacion.
- **Error de listado:** region contextual con `Reintentar`.
- **Sin clientes:** mensaje y accion `Crear primer cliente`.
- **Sin resultados:** mensaje que invita a limpiar filtros.
- **Carga de detalle:** skeleton dentro del panel.
- **Detalle inexistente:** mensaje `Cliente no encontrado` y accion para cerrar.
- **Error de mutacion:** alerta dentro del formulario.

## Accesibilidad Y Responsive

- Todos los inputs tienen etiquetas asociadas.
- Los iconos decorativos usan `aria-hidden`.
- Los botones de icono tienen `aria-label` y tooltip cuando sea necesario.
- El estado seleccionado de filtros se expone mediante los controles nativos.
- Tabla y lista movil no aparecen simultaneamente para tecnologia asistiva.
- El panel mantiene foco y se cierra con Escape.
- Los estados de carga usan `role="status"`; errores, `role="alert"`.
- Ningun valor, badge o accion desborda su contenedor desde 320 px.

## Pruebas

### Unitarias

- Lectura, normalizacion y escritura de query params.
- Reinicio de pagina al cambiar criterios.
- Schemas de creacion y edicion.
- Formatos de fecha, plan y estado.

### Componentes

- Toolbar y limpieza de filtros.
- Tabla de escritorio y lista movil.
- Limites y selector de paginacion.
- Drawer: apertura, cierre y Escape.
- Formularios y errores por campo.
- Estados vacios y de error.

### Integracion

- Carga paginada desde MSW.
- Busqueda y filtros reflejados en URL.
- Restauracion del estado desde URL.
- Navegacion a `/app/customers/:customerId` y cierre con historial.
- Creacion y navegacion al detalle nuevo.
- Edicion, invalidacion y actualizacion del listado.
- Reintento ante errores de listado y detalle.
- Persistencia de valores ante error de mutacion.

## Criterios De Aceptacion

- La URL restaura busqueda, filtros, pagina, tamano y cliente seleccionado.
- Crear y editar actualizan tabla, detalle y dashboard sin recarga manual.
- Los formularios bloquean datos invalidos y conservan valores ante errores.
- Los estados asincronos no provocan cambios abruptos de layout.
- La pantalla es utilizable por teclado y legible desde 320 px.
- No se incluyen funciones fuera del alcance acordado.
- `npm test -- --run`, `npm run lint`, `npm run typecheck` y `npm run build` terminan con codigo 0.
- La documentacion y el codigo se registran juntos en un unico commit local al completar la fase. No se realiza push.
