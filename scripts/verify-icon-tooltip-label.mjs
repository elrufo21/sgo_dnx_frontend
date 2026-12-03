import assert from "node:assert/strict";
import { shortIconTooltipLabel } from "../src/components/common/iconTooltipLabel.ts";

for (const [input, expected] of [
  ["Buscar por fechas", "Buscar"], ["Exportar a Excel", "Excel"],
  ["Descargar informe PDF con nombre de cierre e ID", "PDF"],
  ["Enviar informe PDF por correo", "Correo"], ["Eliminar movimiento", "Eliminar"],
  ["Página anterior", "Página anterior"], ["Cerrar sesión", "Cerrar sesión"],
  ["Mostrar contraseña", "Mostrar contraseña"], ["Detalle especial", "Detalle especial"],
]) assert.equal(shortIconTooltipLabel(input), expected);
console.log("Textos de ayudas de iconos: OK");
