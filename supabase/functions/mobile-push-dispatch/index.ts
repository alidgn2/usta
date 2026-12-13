// Only the trusted scheduler knows this random capability. The service-role key never leaves Supabase.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { deliver, type Job } from './delivery.ts';

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response(null, { status: 405 });
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const url = Deno.env.get('SUPABASE_URL');
  if (!key || !url) return new Response(null, { status: 503 });
  const proof = req.headers.get('x-dispatch-proof') ?? '';
  if (!/^[a-f0-9]{64}$/.test(proof)) return new Response(null, { status: 401 });
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const auth = await db.rpc('priskoci_dispatch_authorized', { p_proof: proof });
  if (auth.error || auth.data !== true) return new Response(null, { status: 401 });
  const jobs = await db.rpc('priskoci_claim_push', { p_limit: 60 });
  if (jobs.error) return new Response(null, { status: 503 });
  const outcomes = await deliver((jobs.data ?? []) as Job[]);
  if (!outcomes.length) return Response.json({ processed: 0 });
  const result = await db.rpc('priskoci_finish_push', { p_results: outcomes });
  if (result.error) return new Response(null, { status: 503 });
  return Response.json({ processed: result.data });
});
