import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { verifyEvent } from '../functions/_shared/pocketsflow-event.ts';

const raw = JSON.stringify({ type: 'order.completed', id: 'evt_sample', customer: { email: 'sample@example.test' } });
const secret = 'test-fixture';
const now = Math.floor(Date.now() / 1000);
function sign(t, body = raw) {
  return 't=' + t + ',v1=' + createHmac('sha256', secret).update(t + '.' + body).digest('hex');
}
test('signed receipts omit customer details', async () => {
  assert.deepEqual(await verifyEvent(raw, sign(now), secret), {
    event_id: 'evt_sample', kind: 'order.completed', reference_id: null,
  });
  const refund = raw.replace('completed', 'refunded');
  assert.equal((await verifyEvent(refund, sign(now, refund), secret)).kind, 'order.refunded');
});
test('reject invalid, stale and modified notifications', async () => {
  assert.equal(await verifyEvent(raw, '', secret), null);
  assert.equal(await verifyEvent(raw, sign(now - 301), secret), null);
  assert.equal(await verifyEvent(raw + ' ', sign(now), secret), null);
  assert.equal(await verifyEvent(raw, sign(now), ''), null);
});
