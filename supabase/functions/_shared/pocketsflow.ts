// Server only. A checkout session is not proof of payment and never awards credits.
type Config = {
  key: string;
  shop: string;
  products: Record<5 | 15 | 30, string>;
};

export async function createTestCheckout(
  config: Config,
  count: number,
  orderId: string,
  send: typeof fetch = fetch,
) {
  if (count !== 5 && count !== 15 && count !== 30) throw Error('Unknown package');
  if (!/^pk_test_\S+$/.test(config.key)) throw Error('Test key required');
  if (!/^[a-z0-9-]+$/.test(config.shop)) throw Error('Invalid shop');
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(orderId)) throw Error('Invalid order');
  const ids = [config.products[5], config.products[15], config.products[30]];
  if (ids.some(id => !id?.trim()) || new Set(ids).size !== 3) throw Error('Invalid product mapping');

  const response = await send('https://api.pocketsflow.com/checkout/sessions', {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
    headers: { Authorization: 'Bearer ' + config.key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ productId: config.products[count], clientReferenceId: orderId }),
  });
  if (response.status !== 201) throw Error('Checkout unavailable');
  const { id, url } = await response.json();
  if (typeof id !== 'string' || !id || typeof url !== 'string') throw Error('Invalid session');
  const target = new URL(url);
  if (target.origin !== 'https://' + config.shop + '.pocketsflow.com' || target.username || target.password) {
    throw Error('Unexpected checkout destination');
  }
  return { id, url: target.href };
}
