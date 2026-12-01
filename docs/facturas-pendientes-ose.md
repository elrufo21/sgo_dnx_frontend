# Facturas pendientes de OSE

La pantalla **Contabilidad / Envío de facturas pendientes** lista los documentos pendientes de envío a OSE de la compañía de la sesión, sin límite de fechas. Si no se identifica la compañía, la consulta se detiene y muestra un error. **Actualizar** vuelve a consultar los pendientes.

- Incluye facturas (`TipoCodigo = 01`) y notas de crédito (`TipoCodigo = 07`).
- El estado SUNAT queda fijo en `PENDIENTE`; el selector se conserva comentado en el componente por solicitud funcional.
- La consulta usa `GET /Nota/facturas-servicio` con `pendientesOse=true`, por lo que el filtro también queda aplicado en la API.
- La API usa `dbo.uspListarFacturasServicioWeb`: primero filtra y pagina los IDs y despues obtiene detalles, archivos y notas de credito. El comando SQL limita la espera a 15 segundos y el cliente a 20; un error no se convierte en una lista vacia. Ver [optimizacion de listados](../../sgo_dnx_backend/docs/optimizacion-listados-caja-facturas.md).
- Si aparece el error de `IDENTITY_INSERT` sobre `#Candidatas`, revisar y aplicar en la base afectada el [procedimiento corregido](../../sgo_dnx_backend/scripts/sql/20261102_corregir_identidad_facturas_servicio.sql). Está preparado y aún no se ha aplicado en `DXNCOMAS2610`.
- Cada fila cuenta con el botón `Ver` de Lista de ventas y, durante la consulta, se muestra el cargando general del sistema.
- Al abrir un pendiente se ingresa a `/sales/html_capture/:notaId`. Ahí se muestran `Volver` y `Reenviar`; Volver regresa al listado actualizado y Reenviar usa `POST /Nota/documentos/:docuId/reenviar-ose` para emitir el documento guardado.
- Antes de reenviar una factura (`TipoCodigo = 01`), la pantalla valida que el RUC tenga 11 dígitos, pase el dígito verificador y exista/esté activo mediante la consulta de documento ya usada al registrar clientes de factura. Si la consulta no lo confirma, no llama al endpoint de reenvío. Las notas de crédito (`TipoCodigo = 07`) no requieren esta consulta de RUC.

## Listado de Facturas de servicio

El listado de servicios usa la misma API con `soloServicio=true`. `DataTable` controla paginacion remota, total de registros y busqueda en todo el rango aplicado (comprobante, cliente, concepto y producto). Solicita solo la pagina visible; el orden es fecha de emision e ID descendentes. La busqueda espera 300 ms al escribir. Los stores comparten una peticion identica en curso y cancelan la anterior al cambiar filtros; ignoran cualquier respuesta tardia.

Al pulsar **Ver**, la aplicación consulta `GET /Nota/facturas-servicio/{docuId}` y abre el detalle de la factura. En bases que tienen `DetalleDocumento.DetalleDescripcion`, se muestra esa descripción y se usa el nombre del producto cuando está vacía; en bases heredadas sin esa columna, se utiliza el nombre registrado en `Producto`. La consulta es de solo lectura y no modifica la estructura SQL. El detalle puede quedar vacío cuando no existe ni descripción ni producto asociado.

El PDF de factura de servicio muestra la fecha de emisión y **M.Pen Pago** junto al cliente. Para crédito muestra una cuota con su fecha de vencimiento y monto en la fila de condiciones, siguiendo el comprobante de escritorio. El monto usa el mismo cálculo que el formulario: total menos detracción (10 % redondeado a soles enteros) y no descuenta pagos posteriores. Se incluye en la vista previa, descarga y PDF adjunto al correo; las facturas de venta que reutilizan la plantilla conservan su distribución.

Despacho OSE conserva su carga completa y su exportacion: recorre las paginas de pendientes del mismo procedimiento. Una pagina fallida interrumpe la carga y muestra error, evitando presentar datos parciales como un listado completo. Una pagina fuera del rango devuelve vacio, incluso cuando la ultima pagina tiene exactamente 200 filas.

Los comprobantes sin nota de venta asociada se identifican como **Sin venta asociada**: el reenvío existente necesita esa nota para reconstruir el documento. Un documento anulado tampoco es elegible para el endpoint de reenvío. El acceso al detalle de venta requiere el permiso `VENTAS.CAPTURAR`, además de `CONTABILIDAD.ENVIO_FACTURAS` para el listado.

El listado utiliza la barra y los totales compartidos del sistema. La búsqueda filtra localmente las filas cargadas; el contador y el importe reflejan ese filtro. **Actualizar** vuelve a consultar y **Excel** exporta todos los pendientes cargados, incluso si hay texto de búsqueda.
