# Listado genérico basado en configs (flujo y uso)

## Objetivo
Renderizar listados (tabla + acciones CRUD) sin crear componentes `*List.tsx` por módulo. Un componente genérico (`GenericList`) recibe una clave de módulo y arma todo a partir de un config registrado.

## Piezas principales
- `src/app/listing/GenericList.tsx`: componente único que orquesta el listado.
- `src/app/listing/listRegistry.tsx` asocia cada `moduleKey` con su configuración y hooks de datos y acciones.
- Config de lista por módulo (ej. `employee.list.config.ts`, `categories.list.config.ts`, `area.list.config.ts`): define columnas, rutas base y textos de UI.
- `CrudList` (`src/components/ListView.tsx`): renderiza toolbar, acciones y `DataTable` a partir de props que le pasa el genérico.
- Stores/queries del módulo: exponen `data`, `fetchData`, `deleteItem`.

## Cómo funciona el flujo
1) En `src/app/maintenance/routes.tsx`, las rutas de categorías y áreas apuntan directamente a `<GenericList moduleKey="categories" />` y `<GenericList moduleKey="areas" />`.
2) **Resolución en registry**: `GenericList` usa `moduleKey` para obtener la entrada correspondiente en `listRegistry`:
   - `config`: columnas, `basePath`, `idKey`, textos (`createLabel`, `deleteMessage`).
   - `useDeps()`: hook que retorna `{ data, fetchData, deleteItem }` conectados al store o query del módulo.
3) **Render**: `GenericList` invoca `useDeps`, recibe datos y handlers, y renderiza `<CrudList {...config} data={data} fetchData={fetchData} deleteItem={deleteItem} />`.
4) **UI/Acciones**: `CrudList` construye las columnas (usa `DataTable`), muestra botón “Nuevo” (`basePath/create`), links de edición (`basePath/:id/edit`) y confirmación de borrado con `useDialogStore` + `toast` al eliminar.

## Archivos clave

Los listados principales basados en `DataTable` ocupan el espacio restante del panel, incluso sin filas. La tabla o sus tarjetas móviles desplazan los registros y conservan el paginado al pie. El tamaño se recalcula cuando cambia el panel o la ventana. Las tablas integradas en formularios, catálogos y diálogos conservan su propio tamaño; los componentes embebidos pueden indicarlo con `viewportFill={false}`.

Cuando un listado no tiene filas, el mensaje se muestra centrado horizontal y verticalmente en el área disponible; en tablas anchas permanece centrado en la parte visible aunque haya desplazamiento horizontal.
- `src/app/listing/GenericList.tsx`: consumo del registry y render del CrudList.
- `src/app/listing/listRegistry.tsx` registra categorías, áreas, proveedores, feriados, clientes y usuarios.
- `src/app/maintenance/*/*.list.config.ts`: configs de columnas/textos/rutas (ej. `employee.list.config.ts`, `categories.list.config.ts`, `area.list.config.ts`).
- `src/components/ListView.tsx`: implementación de `CrudList` que recibe todo lo necesario.
- `src/shared/config/listConfig.ts`: tipos para configs de listado (`ModuleListConfig`).

## Cómo agregar un nuevo módulo al listado genérico
1) Crear el config de lista: `src/app/<modulo>/<modulo>.list.config.ts` con `basePath`, `columns`, `idKey`, `createLabel`, `deleteMessage`.
2) En `listRegistry.tsx`, agregar una entrada:
   ```ts
   <moduleKey>: {
     config: <moduleListConfig>,
     useDeps: () => {
       const { data, fetchData, deleteItem } = <hook del store/query>;
       return { data, fetchData, deleteItem };
     },
   }
   ```
3) En el router, apuntar la ruta a `<GenericList moduleKey="<moduleKey>" />`.

## Notas
- Las columnas de importes, cantidades y otros valores numéricos se alinean a la derecha, incluidos sus encabezados. Para columnas de `DataTable` usa `meta: { align: "right" }`. Los listados basados en `CrudList` también respetan `tdClassName: "text-right"` en el encabezado. Los códigos, documentos y teléfonos se tratan como identificadores.
- En SIRE compras las columnas dependen de la respuesta del servicio. Se reconocen por el nombre campos como importe, monto, IGV, base imponible, cantidad y tipo de cambio.
- En `DataTable`, la búsqueda local prepara al buscar el texto normalizado una vez por conjunto de filas y columnas y difiere el filtrado para priorizar la escritura. Conserva la búsqueda por términos, acentos y campos anidados; los datos y claves nuevos reconstruyen el índice. `manualFiltering` conserva la búsqueda remota sin crear el índice ni filtrar la página recibida. No cambia las consultas ni la paginación. Los resultados pueden actualizarse después de la escritura mientras React completa el filtrado.
- `SearchInput` ocupa el ancho disponible de su contenedor. En los listados, el buscador ocupa como máximo la mitad de la barra en pantallas amplias; en pantallas pequeñas conserva el espacio disponible y la barra acomoda los controles cuando no caben.
- `IconButtonTooltips` muestra ayuda solo en los botones de icono para buscar o exportar a Excel o PDF, con los textos «Buscar», «Excel» y «PDF». Los demás iconos, incluidos los calendarios, no muestran esta ayuda. El nombre accesible completo se conserva. Usa un `Popper` de MUI fuera de los contenedores con desplazamiento para evitar recortes; aparece al pasar el mouse o recibir foco y se cierra con Escape. Los botones de icono deben tener un nombre accesible que describa su acción. Los botones con texto visible conservan su presentación habitual.
- Personal usa `src/app/maintenance/employees/pages/employeeListPage.tsx`, que conecta `CrudList` con las acciones de mantenimiento y su filtro de estado.
- Para módulos que requieran lógica adicional en la vista de lista, puede extenderse `useDeps` (por ejemplo, prefiltros) o incorporar props extra en el config y consumirlos en `CrudList`/`GenericList`.
# Consulta por rangos de fechas

En los listados con filtros de rango, cambiar la fecha inicial prepara el valor; la consulta se ejecuta al seleccionar la fecha final o pulsar el botón de consulta. Esto incluye resúmenes enviados, notas de crédito, SIRE y el detalle de vista previa de inventario. Los campos de fecha usados para editar datos o recuperar saldos iniciales no son filtros de listado.
# Totales de listados

El componente compartido `TotalsSummary` presenta cuadros compactos, alineados a la derecha, con la etiqueta encima del importe y ancho adaptable al contenido. Cuando hay varios importes se muestran juntos y se apilan en pantallas pequeñas. Los pies de resúmenes de boletas, PDT, Caja Chica, depósitos, captura OBS, notas de pedido y los demás listados que lo usan conservan sus colores por importe. Las tarjetas informativas de SIRE mantienen su ubicación y alinean su contenido a la derecha.
