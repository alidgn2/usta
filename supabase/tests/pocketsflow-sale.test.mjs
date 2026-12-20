import test from 'node:test';
import assert from 'node:assert/strict';
import { readTestSale } from '../functions/_shared/test-sale.ts';

const id = '000000000000000000000001';
const event = { type: 'order.completed', order: { id }, currency: 'eur', product: { id: 'small' }, amountBeforeTax: 7.5 };
const api = (extra = {}) => async () => Response.json({
  sale: { _id: id, productId: 'small', grossAmount: 9.07, currency: 'eur', amountBeforeTax: 7.5, ...extra },
});
const verify = (sale, type = 'order.completed') =>
  readTestSale(JSON.stringify({ ...event, type }), 'pk_test_fixture', api(sale));
test('sale and cumulative refund use cents, not event amounts', async () => {
  assert.equal((await verify({})).p_net,750);
  assert.equal((await verify({refundedAmount: 2.15}, 'order.refunded')).p_refunded,215);
  assert.equal((await verify({isRefunded:true,refundedAmount:9.07}, 'order.refunded')).p_refunded,907);
  await assert.rejects(verify({}, 'order.refunded'));
});
test('reject mismatched order, currency, product, environment or price', async () => {
  for (const change of [{_id:'wrong'}, {currency:'usd'}, {productId:'wrong'}, {testMode:false}, {amountBeforeTax:0}])
    await assert.rejects(verify(change));
});
