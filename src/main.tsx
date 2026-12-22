import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { mailCode } from './help/mailLinks';
import { MobileReturn } from './components/MobileReturn';
import './index.css';
import { RecoveryBoundary, recoveryText } from './help/RecoveryBoundary';
import { recordFailure } from './lib/diagnostics';

const root = createRoot(document.getElementById('root')!);
const query = new URLSearchParams(window.location.search);
window.addEventListener('error', () => recordFailure('runtime'));
window.addEventListener('unhandledrejection', () => recordFailure('promise'));
function retryScreen(retry: () => void) {
  let lang = document.documentElement.lang.split('-')[0];
  try { lang = localStorage.getItem('usta-lang') || lang; } catch { /* Use document language */ }
  const locale = lang === 'en' || lang === 'ru' || lang === 'tr' ? lang : 'cnr';
  return <main role="alert" className="min-h-dvh grid place-content-center gap-5 text-center p-6 bg-forest-50">
    <span className="font-bold text-forest-700">PRISKOČI</span>
    <h1 className="text-2xl font-bold">{recoveryText.title[locale]}</h1>
    <button className="btn-primary" onClick={retry}>{recoveryText.retry[locale]}</button>
  </main>;
}
// Web auth uses the implicit flow. Only the mobile app creates a PKCE challenge.
// Handle the site-root fallback before creating the browser's Supabase client.
if (
  window.location.pathname === '/mobile-auth' ||
  (query.has('code') && !window.location.hash.includes('access_token='))
) {
  const lang = query.get('lang') || navigator.language.split('-')[0];
  const code =
    query.getAll('code').length === 1 && !query.has('error') && !location.hash.includes('error=')
      ? mailCode(query.get('code') || '')
      : null;
  const pending =
    !code && query.get('flow') === 'email_change' && !query.has('error') && !location.hash.includes('error=');
  history.replaceState(null, '', '/mobile-auth');
  root.render(
    <MobileReturn
      code={code}
      pending={pending}
      lang={lang === 'tr' || lang === 'ru' || lang === 'en' ? lang : 'cnr'}
    />,
  );
} else {
  void import('./App.tsx').then(({ default: App }) =>
    root.render(
      <StrictMode>
        <RecoveryBoundary fallback={retryScreen} report={() => recordFailure('render')}>
          <App />
        </RecoveryBoundary>
      </StrictMode>,
    ),
  ).catch(() => {
    recordFailure('startup');
    root.render(retryScreen(() => location.reload()));
  });
}
