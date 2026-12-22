import { reportKey, tally, type FailureCode } from '@/help/diagnostics';

export function localReport() {
  try { return tally(localStorage.getItem(reportKey)); }
  catch { return null; }
}

const lastSent = new Map<FailureCode, number>();
async function sendFailure(code: FailureCode) {
  const { supabase } = await import('./supabase');
  if (!(await supabase.auth.getSession()).data.session) return;
  await supabase.rpc('priskoci_record_error', { platform_name: 'web', failure_code: code });
}

export function recordFailure(code: FailureCode) {
  const now = Date.now();
  if (now - (lastSent.get(code) ?? 0) >= 60000) {
    lastSent.set(code, now);
    void sendFailure(code).catch(() => {});
  }
  try {
    const report = tally(localStorage.getItem(reportKey), code);
    localStorage.setItem(reportKey, JSON.stringify(report));
  } catch { /* Storage can be disabled. Never throw from the error handler. */ }
}
