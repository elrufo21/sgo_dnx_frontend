# Guía de remisión web

## Propósito

La pantalla **Ventas > Guía de remisión** registra borradores de GRE Remitente para traslados con transporte privado y motivo entre establecimientos u otros. También genera en el navegador un XML preliminar UBL 2.1 y su representación impresa en PDF.

## Uso

1. Desde el botón **Guía** de la barra superior, ubicado junto a **Pago V**, abra el listado de guías. Busque por número, destinatario o estado; seleccione una fila para consultarla, o pulse **Nueva guía** para registrar una.
2. Complete el traslado y destinatario, seleccione y agregue ambos puntos con su ubigeo, registre peso y bienes, e ingrese los datos de transporte que correspondan. Los datos de empresa, RUC y dirección inicial se toman de la sesión cuando están disponibles.
3. Revise la serie y el número. **Guardar guía** prepara ambos archivos y solicita el registro. Cuando el servidor confirma el borrador, se descargan el XML y el PDF y se limpia el formulario. La nueva guía conserva la serie y propone el número siguiente, que se puede editar. Si el navegador bloquea alguna descarga automática, use los botones **Descargar XML** o **Descargar PDF** que aparecen encima del formulario.
4. Abra una guía guardada desde el listado y use **PDF** o **XML** junto a **Guardar guía** para descargar los archivos con los datos registrados. El PDF usa A4 y presenta el QR de referencia, el destinatario, las direcciones, la tabla de bienes y los datos de carga y traslado. El recuadro del encabezado crece con su contenido y muestra el RUC, el tipo de guía, la serie y el número.
5. Para volver al listado, pulse la flecha de la guía. Seleccione una fila para abrir un borrador registrado. El formulario se reemplaza por los datos guardados de la compañía de la sesión. Revise los datos antes de generar archivos.

## Alcance

- **Guardar guía** crea un registro para control interno en estado `BORRADOR`. Las descargas generan archivos preliminares sin firma.
- El XML está limitado a los motivos 04 y 13 y modalidad 02, transporte privado.
- La serie y el número son editables. El siguiente número sugerido al guardar es local y la API verifica si está disponible al registrar. La firma y el envío a SUNAT requieren un flujo de emisión.
- El comando `npm run verify:gre-xml` comprueba el tipo de documento, el escapado de texto y el nombre de archivo.


## Registro en SQL

El botón llama a `POST /api/v1/gre-remitente` con el permiso `VENTAS.GUIA_REMISION`. La API toma el usuario y la compañía de la sesión, consulta el RUC y razón social del emisor y valida el formulario. El borrador guarda esos datos, la fecha de registro y el formulario con destinatario, transporte, puntos de traslado, peso y bienes. La serie y el número quedan indexados por compañía.

El administrador de SQL debe aplicar, en orden, `scripts/sql/20261205_gre_remitente_web.sql` y `scripts/sql/20261205_gre_remitente_procedimientos.sql` del backend en la base de `DefaultConnection`. El segundo instala los procedimientos de emisor, guardado, consulta y listado; la API usa esos procedimientos y valida los datos antes de guardarlos. La tabla `dbo.GreRemitenteWeb` guarda cada borrador en una sola fila. La columna `Datos` almacena el detalle como JSON en `nvarchar(max)` para funcionar también en instalaciones de SQL Server 2008. El registro es independiente de las guías antiguas y de los movimientos de inventario.

Crear un borrador devuelve su identificador y número. Reintentar con los mismos datos devuelve el mismo identificador. Si se usan la misma compañía, serie y número con datos distintos, la API devuelve un conflicto y conserva la guía registrada.
El listado `GET /api/v1/gre-remitente` devuelve los borradores de la compañía, ordenados del más reciente al más antiguo; la búsqueda, el filtro opcional por fecha de traslado y la paginación se realizan en el navegador. El botón de suma junto al buscador abre una nueva guía y Actualizar vuelve a consultar el listado. La consulta `GET /api/v1/gre-remitente/{serie}/{numero}` busca el borrador dentro de la compañía de la sesión. La pantalla exige que el RUC y la razón social actuales coincidan con los que se guardaron junto al documento antes de cargarlo. Si el emisor cambió, debe revisarse el registro antes de generar archivos.

## Formulario de traslado y ubigeos

La vista ordena los datos de la guía, el destinatario, el transporte, los puntos de traslado, los bienes y los datos de la carga en un solo formulario. Los títulos van encima de los campos para aprovechar el ancho de cada sección. Las acciones de guardado y descarga están en el encabezado. En cada punto, completa el ubigeo y la dirección, y pulsa **Agregar punto** para incorporarlo a la guía. El catálogo compartido con ventas muestra código, descripción y cantidad en la guía. **Ver seleccionados** abre el detalle y permite agregar un bien manualmente. Ingresa el peso bruto total y su unidad en **Datos de la carga**.

Al abrir la guía, el tipo y el motivo comienzan en **Seleccione** y son obligatorios. Con motivo **13 - Otros**, la descripción también es obligatoria. Para **Traslado de la misma empresa** se completa el motivo `13 - Otros`, con `TRASLADO DE MERCADERIA` y sin documento relacionado. El tipo de destinatario se elige independientemente.

En **¿El destinatario es el mismo remitente?**, seleccionar **Sí** muestra la razón social y RUC del emisor de la sesión y valida que coincidan. Seleccionar **No** limpia la selección anterior y exige agregar otro destinatario. Cambiar entre las dos opciones limpia los datos anteriores para evitar reutilizarlos por error. La elección y los datos son obligatorios al guardar o descargar la guía.

El formulario permite seleccionar el motivo 04 o 13 (otros exige descripción) y elegir los puntos de partida y llegada mediante departamento, provincia, distrito y dirección. Agregar cada punto guarda el texto visible y el ubigeo de seis dígitos; cambiar los campos obliga a agregarlo nuevamente. El catálogo de productos usa la misma búsqueda y selección por cantidad de ventas; también se pueden ingresar bienes manualmente. El peso bruto se registra manualmente en kilogramos o toneladas: no se supone un peso por producto.

Cuando el destinatario no es el remitente, **Agregar destinatario** abre un modal que solicita DNI o RUC, número y nombre o razón social; el número debe tener 8 u 11 dígitos según el tipo. **Consultar documento** usa el servicio existente cuando está configurado; si falla, se puede escribir el nombre manualmente. Al guardar, el destinatario forma parte del borrador. La casilla de frecuente guarda sus datos localmente en el navegador, separados por RUC de empresa; no sincroniza con otros equipos. Se puede cambiar o quitar el destinatario. El tipo 01 del XML corresponde a DNI y 6 a RUC.

Debajo de los bienes aparece **Datos generales de la carga** con la unidad de peso y el peso bruto total. Kilogramo es la unidad inicial; el peso debe ser mayor que cero y se incorpora al XML y al PDF preliminares.

La guía usa siempre el catálogo de Ventas correspondiente al flag de lista en tabla, independientemente de la configuración de la compañía. El buscador filtra por código o nombre; se agrega cada producto escribiendo su cantidad y se revisa en **Ver seleccionados**. La cantidad completa se refleja en el catálogo y el detalle al editarla. Borrar la cantidad o dejarla en cero quita el producto. Al agregar un producto, se toma el código SUNAT de su categoría por el identificador de sublínea. Si no existe categoría o código, el campo queda disponible para ingresarlo manualmente. El código se guarda con el bien y aparece en el PDF y el XML. Los productos del catálogo se distinguen por su identificador incluso si comparten código. Al borrar la búsqueda o pulsar Escape se muestra el detalle sin perder los bienes; **Ver productos** vuelve al catálogo. También es posible agregar un bien manual desde el detalle. La selección y el filtrado son locales y no realizan movimientos de inventario.

La opción de vehículo M1/L activa el indicador correspondiente y permite omitir el conductor. La generación sigue siendo preliminar y solo contempla transporte privado; el transbordo programado y la emisión real no están implementados. Las condiciones definitivas y el XML deben validarse con SUNAT para cada caso antes de su uso. El PDF muestra explícitamente que es un borrador sin valor tributario.

Los ubigeos se incluyen localmente para funcionar sin conexión: datos de [RitchieRD/ubigeos-peru-data](https://github.com/RitchieRD/ubigeos-peru-data), licencia CC0, consultados el 04/12/2026. Su vigencia y correspondencia con SUNAT deben revisarse periódicamente.
