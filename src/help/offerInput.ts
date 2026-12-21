export function parseEuros(price: string) {
  const value = price.trim().replace(',', '.');
  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(value)) return null;
  const amount = Number(value);
  return Number.isSafeInteger(Math.round(amount * 100)) ? amount : null;
}

export function parseOffer(price: string, days: string) {
  const amount = parseEuros(price);
  const duration = Number(days);
  if (amount === null || !/^\d+$/.test(days.trim()) || duration < 1 || duration > 2147483647) return null;
  return { amount, duration };
}
