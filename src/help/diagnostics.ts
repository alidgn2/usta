// Only fixed codes and counts. Never keep error strings, URLs, account data or stack traces.
export const failureCodes = ['startup', 'render', 'runtime', 'promise', 'adminRead', 'adminWrite'] as const;
export type FailureCode = typeof failureCodes[number];
export const reportKey = 'priskoci-health-v1';
export function tally(raw: string | null, code?: FailureCode, now = new Date()) {
  const day = now.toISOString().slice(0, 10);
  let old;
  try { old = JSON.parse(raw ?? '{}'); } catch { old = {}; }
  const counts = Object.fromEntries(failureCodes.map(key => {
    const n = old?.day === day ? old?.counts?.[key] : 0;
    return [key, Math.min(99999, (Number.isSafeInteger(n) && n > 0 ? n : 0) + Number(key === code))];
  }));
  return { day, counts };
}
