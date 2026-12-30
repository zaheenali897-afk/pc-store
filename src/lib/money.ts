/** Amounts are whole numbers in the currency's smallest unit. */
export function currencyDigits(currency: string) {
  return new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
}

export function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat("en", { style: "currency", currency }).format(amount / 10 ** currencyDigits(currency));
}

/** Reads a typed amount such as "49.90" without using floating-point maths. Returns null if it is not valid. */
export function parseMoney(text: string, currency: string) {
  const digits = currencyDigits(currency);
  const match = /^(\d{1,9})(?:\.(\d+))?$/.exec(text.trim());
  if (!match || (match[2]?.length ?? 0) > digits) return null;
  const amount = Number(match[1] + (match[2] ?? "").padEnd(digits, "0"));
  return amount <= 2_000_000_000 ? amount : null;
}

export function moneyInput(amount: number, currency: string) {
  return (amount / 10 ** currencyDigits(currency)).toFixed(currencyDigits(currency));
}
