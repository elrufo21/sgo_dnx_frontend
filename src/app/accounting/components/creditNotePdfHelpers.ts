import type { CreditNote, CreditNoteItem } from "../types/creditNoteTypes";

export type CreditNotePdfInfo = {
  direccion?: string;
  nombreComercial?: string;
  email?: string;
  hash?: string;
  gravada?: number | null;
  descuento?: number | null;
  icbper?: number | null;
  tipoReferencia?: string;
};

export function creditNotePdfFilename(note: CreditNote, companyRuc?: string): string {
  const ruc = String(companyRuc ?? "").trim();
  const serie = String(note.serie ?? "").trim().replace(/[^a-zA-Z0-9_-]/g, "_");
  const numero = String(note.numero ?? "").trim().replace(/[^a-zA-Z0-9_-]/g, "_");
  if (/^\d{11}$/.test(ruc) && serie && numero) return `${ruc}-07-${serie}-${numero}.pdf`;
  return `nota-credito-${[serie, numero].filter(Boolean).join("-") || "sin-numero"}.pdf`;
}

export function buildCreditNoteQrData(note: CreditNote, companyRuc?: string, hash?: string): string {
  const ruc = String(companyRuc ?? "").trim();
  const serie = String(note.serie ?? "").trim();
  const numero = String(note.numero ?? "").trim();
  const fecha = String(note.fecha ?? "").trim();
  const igv = Number(note.igv);
  const total = Number(note.total);
  if (!/^\d{11}$/.test(ruc) || !serie || !numero || !/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !Number.isFinite(igv) || !Number.isFinite(total)) return "";
  const clienteRuc = String(note.ruc ?? "").trim();
  const clienteDni = String(note.dni ?? "").trim();
  const document = /^\d{11}$/.test(clienteRuc) ? clienteRuc : /^\d{8}$/.test(clienteDni) ? clienteDni : "";
  return [ruc, "07", serie, numero, igv.toFixed(2), total.toFixed(2), fecha, document ? (document.length === 11 ? "6" : "1") : "0", document, String(hash ?? "").trim()].join("|");
}

export function creditNoteLineAmounts(note: CreditNote, items: CreditNoteItem[], discount?: number | null): number[] {
  const amounts = items.map((item) => Math.round(Number(item.cantidad) * Number(item.precio) * 100) / 100);
  const total = Math.round(Number(note.total) * 100);
  const gross = amounts.reduce((sum, amount) => sum + Math.round(amount * 100), 0);
  const discountCents = Math.round(Number(discount ?? 0) * 100);
  return items.length && Number.isFinite(total) && amounts.every(Number.isFinite) && (gross === total || (discount != null && gross - discountCents === total))
    ? amounts
    : items.map((item) => item.importe);
}
