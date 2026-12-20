import test from 'node:test';
import assert from 'node:assert/strict';
import { offerPackages } from '../../src/help/topics.ts';
import { createTestCheckout } from '../functions/_shared/pocketsflow.ts';

const config = { key: 'pk_test_fixture', shop: 'example', products: { 5: 'a', 15: 'b', 30: 'c' } };
const ref = '11111111-2222-4333-8444-555555555555';
const url = 'https://example.pocketsflow.com/checkout';
for (const { count } of offerPackages) {
  test('checkout for ' + count + ' offers', async () => {
    const session = await createTestCheckout(config, count, ref, async (endpoint, init) => {
      assert.equal(endpoint, 'https://api.pocketsflow.com/checkout/sessions');
      assert.equal(init.method, 'POST');
      assert.equal(init.headers.Authorization, 'Bearer ' + config.key);
      assert.deepEqual(JSON.parse(init.body), { productId: config.products[count], clientReferenceId: ref });
      return Response.json({ id: 'cs_fixture', url }, { status: 201 });
    });
    assert.equal(session.url, url);
  });
}
test('reject live credentials and unsupported packages before calling the API', async () => {
  const never = () => assert.fail('unexpected request');
  await assert.rejects(createTestCheckout({ ...config, key: 'pk_live_fixture' }, 5, ref, never), /Test key/);
  await assert.rejects(createTestCheckout(config, 99, ref, never), /Unknown package/);
});
test('reject failed checkouts and foreign redirects', async () => {
  await assert.rejects(createTestCheckout(config, 5, ref, async () => new Response(null, { status: 401 })), /unavailable/);
  const fake = async () => Response.json({ id: 'cs_fixture', url: 'https://example.pocketsflow.com.invalid/' }, { status: 201 });
  await assert.rejects(createTestCheckout(config, 5, ref, fake), /destination/);
});
