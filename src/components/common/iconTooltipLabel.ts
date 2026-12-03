export function shortIconTooltipLabel(value: string): string {
  const label = value.trim();
  if (/\b(?:excel|xlsx)\b/i.test(label)) return "Excel";
  if (/\bcorreo\b/i.test(label)) return "Correo";
  if (/\bpdf\b/i.test(label)) return "PDF";
  if (/^cerrar sesi[oó]n\b/i.test(label)) return "Cerrar sesión";
  if (/^(?:primera|[uú]ltima|siguiente|anterior|p[aá]gina)\b/i.test(label)) return label;
  if (/^(?:mostrar|ocultar)\b/i.test(label) && /contrase[nñ]a/i.test(label)) return /^(?:mostrar)/i.test(label) ? "Mostrar contraseña" : "Ocultar contraseña";
  const actions: Array<[RegExp, string]> = [
    [/^buscar\b/i, "Buscar"], [/^consultar\b/i, "Consultar"],
    [/^actualizar\b/i, "Actualizar"], [/^eliminar\b/i, "Eliminar"],
    [/^quitar\b/i, "Quitar"], [/^cerrar\b/i, "Cerrar"],
    [/^editar\b/i, "Editar"], [/^(?:nuevo|nueva)\b/i, "Nuevo"],
    [/^agregar\b/i, "Agregar"], [/^guardar\b/i, "Guardar"],
    [/^descargar\b/i, "Descargar"], [/^exportar\b/i, "Exportar"],
    [/^volver\b/i, "Volver"], [/^limpiar\b/i, "Limpiar"],
    [/^ver\b/i, "Ver"], [/^imprimir\b/i, "Imprimir"],
  ];
  return actions.find(([pattern]) => pattern.test(label))?.[1] ?? label;
}
