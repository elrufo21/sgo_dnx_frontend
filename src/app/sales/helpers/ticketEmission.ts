import { formatDate, formatDateTime } from "../../../shared/helpers/formatDate.ts";

// The existing sales API exposes NotaFecha, which may differ from the CPE issue time.
export function ticketEmissionFromSale(value: string) {
  const raw = value.trim();
  if (!/(?:T|\s)\d{1,2}:\d{2}/.test(raw)) return null;
  const date = formatDate(raw);
  const dateTime = formatDateTime(raw);
  if (!date || !dateTime) return null;
  const [day, month, year] = date.split("/");
  return { date, dateTime, dateISO: `${year}-${month}-${day}` };
}
