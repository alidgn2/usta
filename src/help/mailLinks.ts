export type MailFlow = 'signup' | 'recovery' | 'email_change';
export const appCallback = 'priskoci://auth/return';
export const siteCallback = 'https://usta-navy.vercel.app/mobile-auth';
export function mailCode(input: string) {
  return /^[A-Za-z0-9_-]{24,160}$/.test(input) ? input : null;
}
export function parseMailLink(input: string) {
  try {
    const url = new URL(input);
    const base = input.split(/[?#]/, 1)[0];
    if (base !== appCallback && base !== siteCallback) return null;
    if (url.hash || url.searchParams.get('error') || url.searchParams.getAll('code').length !== 1)
      return null;
    return mailCode(url.searchParams.get('code') || '');
  } catch {
    return null;
  }
}
export function appLink(code: string) {
  if (!mailCode(code)) throw new Error('Invalid code');
  return appCallback + '?code=' + encodeURIComponent(code);
}
export const callbackUrl = (flow: MailFlow, language: string) =>
  siteCallback + '?flow=' + flow + '&lang=' + encodeURIComponent(language);
