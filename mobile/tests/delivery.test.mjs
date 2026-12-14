import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deliver, payload } from '../../supabase/functions/mobile-push-dispatch/delivery.ts';
const base = {
  device_id: 'device-1',
  id: 1,
  token: 'recipient',
  claim_token: 'lease',
  panel: 'customer',
  kind: 'message',
  language: 'tr',
  ticket: null,
};

test('payload contains only opaque device routing and generic text', () => {
  const result = payload({ ...base, text: 'private', phone: 'private' });
  assert.deepEqual(result.data, { kind: 'message', role: 'customer', device: 'device-1' });
  assert(!JSON.stringify(result).includes('private'));
});
test('one invalid device cannot duplicate other notifications and pending receipts do not resend', async () => {
  const calls = [];
  const outcomes = await deliver(
    [base, { ...base, id: 2, token: 'dead' }, { ...base, id: 3, ticket: 'previous' }],
    async (url, init) => {
      calls.push([url, JSON.parse(init.body)]);
      return Response.json({
        data: url.endsWith('/send')
          ? [
              { status: 'ok', id: 'waiting' },
              { status: 'error', details: { error: 'DeviceNotRegistered' } },
            ]
          : { previous: { status: 'ok' } },
      });
    },
  );
  assert.equal(calls.length, 2);
  assert.equal(calls[0][1].length, 2);
  assert.deepEqual(calls[1][1], { ids: ['previous'] });
  assert.deepEqual(
    outcomes.map((x) => x.state),
    ['ticket', 'gone', 'ok'],
  );
  assert.equal(outcomes[1].token, 'dead');
});
test('temporary errors and missing receipts are retried', async () => {
  const outcomes = await deliver([base, { ...base, id: 4, ticket: 'previous' }], async () => {
    throw new Error('offline');
  });
  assert.deepEqual(
    outcomes.map((x) => x.state),
    ['retry', 'retry'],
  );
});

test('personal checks use the Android channel and localised test copy', () => {
  const sample = payload({ ...base, kind: 'test' });
  assert.equal(sample.data.kind, 'test');
  assert.match(sample.body, /test bildirimi/);
  assert.equal(sample.priority, 'high');
  assert.equal(sample.channelId, 'default');
});
