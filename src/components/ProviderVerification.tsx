import { titles } from '@/help/topics';
import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useI18n } from '@/i18n/context';
import type { ProviderVerification as Status } from '@/types';

export function ProviderVerificationForm({ userId, status, onSubmitted }: { userId: string; status: Status; onSubmitted: () => void | Promise<void> }) {
  const { t, lang } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async () => {
    if (!file || busy) return;
    const allowed: Record<string, string> = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
    if (!allowed[file.type] || file.size <= 0 || file.size > 5 * 1024 * 1024) { setError(t('verification.invalid')); return; }
    setBusy(true); setError('');
    const path = `${userId}/${crypto.randomUUID()}.${allowed[file.type]}`;
    let submitted = false;
    try {
      const { error: uploadError } = await supabase.storage.from('verification-documents').upload(path, file, { contentType: file.type });
      if (uploadError) throw uploadError;
      const { error: submitError } = await supabase.rpc('usta_submit_verification', { p_path: path });
      if (submitError) throw submitError;
      submitted = true;
      setFile(null);
      await onSubmitted();
    } catch {
      if (!submitted) await supabase.storage.from('verification-documents').remove([path]);
      setError(t('verification.submitError'));
    } finally { setBusy(false); }
  };
  return <div className="mt-5 border-t border-forest-100 pt-5 space-y-3">
    <h2 className="font-semibold text-forest-900 flex items-center gap-2"><ShieldCheck size={18} />{t('prov.verification')}</h2>
    <a className="text-sm underline text-forest-700" href="#privacy" target="_blank" rel="noopener noreferrer">{titles.privacy[lang]} ↗</a>
    {status === 'pending' ? <p className="text-sm text-forest-600">{t('verification.pending')}</p> : status === 'verified' ? <p className="text-sm text-forest-600">{t('verification.verified')}</p> : <>
      <p className="text-sm text-forest-600">{t('verification.instructions')}</p>
      <label className="label" htmlFor="verification-document">{t('verification.document')}</label>
      <input id="verification-document" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="input" onChange={(event) => { setFile(event.target.files?.[0] ?? null); setError(''); }} />
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button type="button" className="btn-secondary" onClick={() => void submit()} disabled={!file || busy}>{busy ? t('common.loading') : t('verification.submit')}</button>
    </>}
  </div>;
}
