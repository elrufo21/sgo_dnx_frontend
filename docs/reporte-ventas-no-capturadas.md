# Reporte de ventas que no se capturaron

En **Reportes → Ventas que no se capturaron**, la aplicación presenta el reporte de conceptos OBS inspirado en `ReportConceptoOBS` del escritorio. El rango inicial va del primer al último día del mes actual. Seleccionar el concepto, pulsar Buscar o aceptar la fecha final consulta el reporte; el texto de cliente filtra las filas cargadas. Los totales y el PDF corresponden a las filas visibles. Incluye emisión (fecha de pago), documento, nota, concepto, código, cliente, total y usuario.

El valor inicial es `VENTA LIBRE`, como en el código de escritorio; la lista también admite los conceptos manuales y los valores `PUNTOS A ...` existentes en notas. `POR PASAR` y `POR PASAR AL OBS` son valores de registro distintos. El reporte consulta por coincidencia exacta de concepto y `NotaFechaPago`, como la definición histórica de `uspConceptosOBS`. No es el cruce de `TABLAOBS` contra el facturador usado por el informe de caja.

`GET /api/v1/ObsConceptReport` requiere autenticación y `VENTAS.VER`. Depende de `dbo.uspConceptosOBSWEB`; el administrador debe revisar y ejecutar [el script independiente](../../sgo_dnx_backend/scripts/sql/20261130_uspConceptosOBSWEB.sql) en la base de destino. No cambia `uspConceptosOBS`, no se ha aplicado ni se han probado datos reales.

La barra de filtros coloca concepto y cliente antes de **Exportar PDF**, las fechas y **Buscar**. El buscador de cliente ocupa el espacio disponible en pantallas amplias y los controles se acomodan en varias filas en pantallas pequeñas. El título se muestra en el encabezado de la aplicación.
