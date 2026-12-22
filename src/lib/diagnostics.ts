import { reportKey, tally, type FailureCode } from '@/help/diagnostics';

export function localReport() {
  try { return tally(localStorage.getItem(reportKey)); }
  catch { return null; }
}

export function recordFailure(code: FailureCode) {
  try {
    const report = tally(localStorage.getItem(reportKey), code);
    localStorage.setItem(reportKey, JSON.stringify(report));
  } catch { /* Storage can be disabled. Never throw from the error handler. */ }
}
