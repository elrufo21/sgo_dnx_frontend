# Navegación del sidebar

Cuando el menú necesita desplazamiento, la barra es delgada y usa colores acordes al fondo oscuro tanto en escritorio como en móvil.

Cada opción muestra una flecha a la izquierda: hacia abajo para los grupos desplegables y hacia la derecha para los enlaces directos. En el sidebar contraído se conserva el nombre accesible y el título de cada opción.

## Ventas

El módulo **Reportes** del sidebar abre el acceso al reporte anual de ventas y al reporte de productos. Ambos conservan el permiso `VENTAS.VER`; su propósito y uso están en `reportes.md`.

## Menú Caja

El sidebar agrupa bajo **Caja**, en este orden: Control de flujo de caja, Caja Chica, Extraer Ventas OBS, Generar informe final (cuando `Compania.FlagCaja` está activo), Depósitos centros e Ingresos y salidas generales. Cada submenú conserva su ruta, estado de navegación y permiso actual; Caja se oculta si el usuario no tiene acceso a ninguno de sus módulos.

El grupo se despliega al entrar a cualquiera de sus rutas, incluida `/sales/obs_capture` para **Extraer Ventas OBS**. El buscador encuentra tanto el grupo como sus páginas y muestra los submenús coincidentes. En el sidebar colapsado, la flecha de Caja expande el menú para mostrar las páginas.

## Menú Logística

**Logística** agrupa **Apertura y cierre de almacén**, **Guía de salida** y **Guía de ingreso**. La primera conserva la ruta `/warehouse` y su funcionalidad actual; las rutas `/logistica/guia-salida` y `/logistica/guia-ingreso` muestran páginas vacías por ahora. El grupo y sus rutas requieren `MANTENIMIENTO.PRODUCTOS`, el permiso existente para almacén. Al abrir cualquiera de ellas, el grupo se despliega automáticamente y también puede encontrarse mediante el buscador del sidebar.
