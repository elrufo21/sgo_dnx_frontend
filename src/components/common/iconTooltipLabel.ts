export function shortIconTooltipLabel(value: string): string {
  const label = value.trim();
  if (/\bcorreo\b/i.test(label)) return "";
  if (/\b(?:excel|xlsx)\b/i.test(label)) return "Excel";
  if (/\bpdf\b/i.test(label)) return "PDF";
  return /^buscar\b/i.test(label) ? "Buscar" : "";
}
