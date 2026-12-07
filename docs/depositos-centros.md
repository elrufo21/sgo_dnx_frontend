# Depósitos centros

El formulario registra depósitos y otros ingresos de los centros, incluyendo el importe, su descripción y el comprobante adjunto.

El formulario muestra Movimiento a todo el ancho, Entidad bancaria y Nro. operación juntos, y Descripción e importe en filas completas, siguiendo la distribución de Caja Chica.

El comprobante llena el ancho disponible del formulario en un recuadro cuadrado, junto a los iconos del lado derecho; las imágenes rectangulares se recortan solo en esta vista. El icono de vista permite verla completa ampliada; también hay un icono para adjuntar o reemplazar la imagen. Si la imagen no está disponible para la web, se indica en el formulario.

La imagen es obligatoria para registrar un depósito y para reemplazar el comprobante de un depósito existente. El icono **Limpiar imagen** retira la vista y descarta el archivo seleccionado. Al pulsar **Guardar** sin una imagen, se muestra el aviso de que es obligatoria. El comprobante anterior permanece guardado hasta que se confirme su reemplazo.

Si el servidor rechaza el guardado con un mensaje de validación, el formulario muestra ese mensaje. Ante un error de conexión o una respuesta sin mensaje, muestra un aviso general.

El listado inicia con el rango desde el primer día del mes hasta hoy. Al seleccionar una fecha fin y existir un rango válido, la consulta se ejecuta automáticamente; también se puede usar el botón de búsqueda. Si varias consultas coinciden, se muestran los resultados de la más reciente.

En escritorio, el formulario y la tabla comparten el alto disponible de la pantalla. Cada sección se desplaza cuando su contenido no cabe; el paginado y el total permanecen al pie de la tabla. La cantidad de depósitos se consulta en el paginado, sin un contador adicional.

Al elegir **DEPÓSITO** o **TARJETA**, el foco pasa al número de operación. Al elegir una entidad bancaria, también pasa al número de operación. Al elegir **EFECTIVO** o **YAPE**, pasa a descripción para evitar los campos que no aplican.

El número de operación acepta solo dígitos, tanto al escribir como al pegar texto. El backend aplica la misma validación.

Eliminar un depósito pide la contraseña del usuario que inició sesión. La API la valida contra esa misma cuenta antes de eliminar el registro y su imagen.

Al abrir la confirmación de eliminación, el foco se coloca automáticamente en el campo **Tu contraseña**.

El botón **Nuevo** usa el color rojo principal del módulo y limpia el formulario para registrar otro ingreso.
