// Preferred dates are calendar days in Montenegro, not midnight UTC timestamps.
export function localDay(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Podgorica',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  return ['year', 'month', 'day'].map((key) => parts.find((p) => p.type === key)?.value).join('-');
}

export function preferredDate(value: string, today = localDay()) {
  const match = /^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})$/.exec(value.trim());
  if (!match) return null;
  const [, day, month, year] = match;
  const iso = [year, month.padStart(2, '0'), day.padStart(2, '0')].join('-');
  const parsed = new Date(iso + 'T00:00:00Z');
  return Number.isFinite(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === iso && iso >= today
    ? iso
    : null;
}
