import { createClient } from 'npm:@supabase/supabase-js@2';

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
};
const reply = (state: string, status = 200) => Response.json({ state }, { status, headers });
const buckets = new Set(['provider-logos', 'request-photos', 'verification-documents']);

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers });
  if (req.method !== 'POST') return reply('fail', 405);
  const authorization = req.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) return reply('fail', 401);
  try {
    const { user, requested } = await req.json();
    if (typeof user !== 'string' || typeof requested !== 'string') return reply('fail', 400);
    const url = Deno.env.get('SUPABASE_URL')!;
    const auth = { persistSession: false, autoRefreshToken: false };
    const reviewer = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authorization } }, auth,
    });
    // PostgREST verifies the caller's token. Only the SQL function can approve,
    // after checking role, session, request timestamp and outstanding obligations.
    for (let pass = 0; pass < 20; pass++) {
      const { data, error } = await reviewer.rpc('priskoci_review_erasure', { p_user: user, p_requested: requested });
      if (error || !data?.state) return reply('fail', 403);
      if (data.state !== 'files') return reply(data.state);
      const storage = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth }).storage;
      const grouped = new Map<string, string[]>();
      for (const { bucket_id, name } of data.batch) {
        if (!buckets.has(bucket_id) || !name.startsWith(user + '/') || /[\\%]|(^|\/)\.{1,2}(\/|$)/.test(name)) return reply('ownership');
        const paths = grouped.get(bucket_id) ?? [];
        paths.push(name);
        grouped.set(bucket_id, paths);
      }
      for (const [bucket, paths] of grouped) {
        const result = await storage.from(bucket).remove(paths);
        if (result.error || !result.data?.length) return reply('fail', 502);
      }
    }
    return reply('processing');
  } catch { return reply('fail', 500); }
});
