import { createClient } from 'npm:@supabase/supabase-js@2';
import { createTestCheckout } from '../_shared/pocketsflow.ts';
import { verifyEvent } from '../_shared/pocketsflow-event.ts';

const headers = {
  'Access-Control-Allow-Origin': 'https://usta-navy.vercel.app',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
};
const reply = (status: number, data: object = {}) => Response.json(data, { status, headers });
const env = (name: string) => Deno.env.get(name) ?? '';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return reply(200);
  if (req.method !== 'POST') return reply(405);
  const url = env('SUPABASE_URL');
  const auth = { persistSession: false, autoRefreshToken: false };
  try {
    const signature = req.headers.get('x-pocketsflow-signature-v2');
    if (signature !== null) {
      const event = await verifyEvent(await req.text(), signature, env('POCKETSFLOW_TEST_WEBHOOK'));
      if (!event) return reply(400);
      // Only store a test receipt. Never credit a wallet or persist buyer details.
      const db = createClient(url, env('SUPABASE_SERVICE_ROLE_KEY'), { auth });
      const { error } = await db.from('pf_test_events').upsert(event, { onConflict: 'event_id', ignoreDuplicates: true });
      return reply(error ? 503 : 200);
    }
    const authorization = req.headers.get('Authorization');
    if (!authorization?.startsWith('Bearer ')) return reply(401);
    const client = createClient(url, env('SUPABASE_ANON_KEY'), {
      global: { headers: { Authorization: authorization } }, auth,
    });
    const admin = await client.rpc('current_user_is_admin');
    if (admin.error || admin.data !== true) return reply(403);
    const { count } = await req.json();
    if (![5, 15, 30].includes(count)) return reply(400);
    const [small, medium, large] = env('POCKETSFLOW_TEST_PRODUCTS').split(',');
    const ref = crypto.randomUUID();
    const session = await createTestCheckout({
      shop: 'priskoci', key: env('POCKETSFLOW_TEST_KEY'),
      products: { 5: small, 15: medium, 30: large },
    }, count, ref);
    return reply(200, { url: session.url, reference: ref });
  } catch {
    return reply(502);
  }
});
