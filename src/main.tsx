import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { mailCode } from './help/mailLinks';
import { MobileReturn } from './components/MobileReturn';
import './index.css';

const root = createRoot(document.getElementById('root')!);
const query = new URLSearchParams(window.location.search);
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
        <App />
      </StrictMode>,
    ),
  );
}
