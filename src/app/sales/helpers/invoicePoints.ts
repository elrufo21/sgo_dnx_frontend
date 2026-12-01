export function areInvoicePointsCancelled(isExisting: boolean, type: string, ...statuses: (string | null | undefined)[]) {
  return isExisting && type === "01" && statuses.some((status) => ["ANULADO", "BAJA"].includes((status ?? "").trim().toUpperCase()));
}
