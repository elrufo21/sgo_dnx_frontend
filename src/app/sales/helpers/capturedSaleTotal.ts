export function parseObsMoney(value: string): number | null {
  const match = value.replace(/\s/g, "").match(/^(?:S\/)?(\d{1,3}(?:,\d{3})*|\d+)(?:\.(\d{2}))?$/i);
  if (!match) return null;
  const amount = Number(`${match[1].replace(/,/g, "")}.${match[2] || "00"}`);
  return Number.isSafeInteger(Math.round(amount * 100)) && amount >= 0 ? amount : null;
}

export function capturedSaleTotalMatches(original: number, current: number): boolean {
  if (!Number.isFinite(original) || !Number.isFinite(current) || original <= 0) return false;
  const originalCents = Math.round(original * 100);
  const currentCents = Math.round(current * 100);
  return Number.isSafeInteger(originalCents) && Number.isSafeInteger(currentCents) && originalCents === currentCents;
}
