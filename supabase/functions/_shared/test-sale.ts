// Provider API uses major currency units. Avoid floating point wallet arithmetic.
function cents(value: unknown) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 ||
      Math.abs(value * 100 - Math.round(value * 100)) > 0.000001) throw Error('Invalid amount');
  return Math.round(value * 100);
}
export async function readTestSale(raw: string, key: string, send: typeof fetch = fetch) {
  const event = JSON.parse(raw);
  const id = event.order?.id;
  if (!key.startsWith('pk_test_') || !/^[0-9a-f]{24}$/.test(id) || event.currency !== 'eur' && event.currency !== 'EUR')
    throw Error('Invalid test order');
  const response = await send('https://api.pocketsflow.com/orders/' + id, {
    headers: { Authorization: 'Bearer ' + key }, redirect: 'error', signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw Error('Order unavailable');
  const { sale, product } = await response.json();
  const productId = sale?.productId ?? product?._id;
  if (sale?._id !== id || sale.currency?.toLowerCase() !== 'eur' || sale.isDisputed ||
      !productId || productId !== event.product?.id || sale.testMode === false) throw Error('Order mismatch');
  const gross = cents(sale.grossAmount ?? sale.amount);
  const net = cents(sale.amountBeforeTax ?? event.amountBeforeTax);
  const refunded = cents(sale.refundedAmount ?? 0);
  if (!gross || (event.type === 'order.completed' && net !== cents(event.amountBeforeTax)) ||
      (sale.isRefunded || event.type === 'order.refunded') && !refunded) throw Error('Unconfirmed totals');
  return { p_order: id, p_product: productId, p_net: net, p_gross: gross, p_refunded: refunded };
}
