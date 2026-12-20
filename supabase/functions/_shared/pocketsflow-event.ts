export async function verifyEvent(raw: string, signature: string, secret: string) {
  const parts = /^t=(\d{10}),\s*v1=([a-f0-9]{64})$/i.exec(signature);
  if (!secret || !parts || Math.abs(Date.now() / 1000 - Number(parts[1])) >= 300) return null;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  const mac = Uint8Array.from(parts[2].match(/../g)!, pair => parseInt(pair, 16));
  if (!(await crypto.subtle.verify('HMAC', key, mac, enc.encode(parts[1] + '.' + raw)))) return null;
  try {
    const e = JSON.parse(raw);
    if (!['order.completed', 'order.refunded'].includes(e.type) || typeof e.id !== 'string' || !e.id || e.id.length > 180) return null;
    const ref = e.clientReferenceId;
    return { event_id: e.id, kind: e.type, reference_id: typeof ref === 'string' && /^[a-f0-9-]{36}$/i.test(ref) ? ref : null };
  } catch {
    return null;
  }
}
