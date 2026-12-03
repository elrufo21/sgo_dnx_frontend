import assert from "node:assert/strict";
import { shortIconTooltipLabel } from "../src/components/common/iconTooltipLabel.ts";

for (const [input, expected] of [
  ["Buscar por fechas", "Buscar"], ["Exportar a Excel", "Excel"],
  ["Descargar informe PDF con nombre de cierre e ID", "PDF"],
  ["Enviar informe PDF por correo", ""], ["Eliminar movimiento", ""],
  ["Página anterior", ""], ["Cerrar sesión", ""],
  ["Mostrar contraseña", ""], ["Elige fecha, la fecha elegida es 1 de dic de 2026", ""],
]) assert.equal(shortIconTooltipLabel(input), expected);
console.log("Textos de ayudas de iconos: OK");
