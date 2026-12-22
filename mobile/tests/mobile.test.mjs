import { appLink, mailCode, parseMailLink, siteCallback, callbackUrl } from '../../src/help/mailLinks.ts';
import { offerTerms, offerPackages, packagePrice } from '../../src/help/topics.ts';
import { pushDecision } from '../src/pushPolicy.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { localDay, preferredDate } from '../../src/help/dates.ts';
import { groups, topics, titles, ui } from '../../src/help/topics.ts';
import { registerHooks } from 'node:module';
import { chatInset } from '../src/keyboard.ts';
import { parseOffer } from '../../src/help/offerInput.ts';
import { tally } from '../../src/help/diagnostics.ts';

test('diagnostics retain only known counters and reset on the next UTC day', () => {
  const today = new Date('2026-12-22T12:00:00Z');
  const first = tally('broken', 'render', today);
  const second = tally(JSON.stringify({ ...first, email: 'private', counts: { render: 1, other: 8 } }), 'render', today);
  assert.equal(second.counts.render, 2);
  assert.doesNotMatch(JSON.stringify(second), /private|other/);
  assert.equal(tally(JSON.stringify(second), undefined, new Date('2026-12-23')).counts.render, 0);
});

test('web and mobile agree on euro amounts and whole delivery days', () => {
  for (const price of ['12,50', '12.5', ' 12.50 '])
    assert.deepEqual(parseOffer(price, '2'), { amount: 12.5, duration: 2 });
  assert.deepEqual(parseOffer('0', '1'), { amount: 0, duration: 1 });
  for (const price of ['-1', '', '1e3', '1.123', '1,2.3', 'Infinity', '0x20'])
    assert.equal(parseOffer(price, '1'), null);
  for (const days of ['', '0', '1.2', '-4', '1e2', '2147483648'])
    assert.equal(parseOffer('10', days), null);
});
import { canSubmit, documentLimit, identifyDocument, submitDocument } from '../src/verification.ts';

test('chat reserves only overlap remaining after system resize', () => {
  assert.equal(chatInset(80, 720, 500), 300);
  assert.equal(chatInset(80, 420, 500), 0);
  assert.equal(chatInset(80, 380, 500), 0);
  assert.equal(chatInset(80, 720, null), 0);
});

const specimen = (...prefix) => Uint8Array.from([...prefix, ...Array(16).fill(0)]).buffer;
test('verification accepts supported signatures, rejects invalid or large files and locks submitted records', () => {
  assert.equal(identifyDocument(specimen(37,80,68,70,45)), 'application/pdf');
  assert.equal(identifyDocument(specimen(255,216,255)), 'image/jpeg');
  assert.equal(identifyDocument(specimen(137,80,78,71,13,10,26,10)), 'image/png');
  assert.equal(identifyDocument(specimen(82,73,70,70,0,0,0,0,87,69,66,80)), 'image/webp');
  assert.equal(identifyDocument(specimen(71,73,70)), null);
  assert.equal(identifyDocument(new ArrayBuffer(0)), null);
  const large = new Uint8Array(documentLimit + 1);
  large.set([255,216,255]);
  assert.equal(identifyDocument(large.buffer), null);
  assert.deepEqual(['unverified','rejected','verified','pending',null].map(canSubmit), [true,true,false,false,false]);
});

test('verification registers after upload, cleaning up only a failed registration', async () => {
  const doc = { name: 'sample.pdf', mime: 'application/pdf', bytes: specimen(37,80,68,70,45) };
  const path = 'owner/random.pdf';
  const calls = [];
  const actions = {
    async upload(key, data) { assert.equal(data, doc); calls.push('upload:' + key); },
    async register(key) { calls.push('register:' + key); },
    async remove(key) { calls.push('remove:' + key); },
  };
  await submitDocument(doc, path, actions);
  assert.deepEqual(calls.splice(0), ['upload:' + path, 'register:' + path]);
  await assert.rejects(submitDocument(doc, path, { ...actions, async register() { throw Error('rpc'); } }), /rpc/);
  assert.deepEqual(calls.splice(0), ['upload:' + path, 'remove:' + path]);
  await assert.rejects(submitDocument(doc, path, { ...actions, async upload() { throw Error('upload'); } }), /upload/);
  await assert.rejects(submitDocument({ ...doc, mime: 'image/png' }, path, actions), /Invalid document/);
  assert.deepEqual(calls, []);
});

// Metro and Vite resolve extensionless TS imports. Node requires the extension.
const hook = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === './topics' && context.parentURL?.endsWith('/help/content.ts')) {
      return nextResolve('./topics.ts', context);
    }
    return nextResolve(specifier, context);
  },
});
const { matches, faq, documents } = await import('../../src/help/content.ts');
hook.deregister();

test('Montenegro calendar day follows local midnight, including summer time', () => {
  assert.equal(localDay(new Date('2026-12-13T23:10:00Z')), '2026-12-14');
  assert.equal(localDay(new Date('2026-07-05T22:10:00Z')), '2026-07-06');
});
test('requests reject past or impossible dates and preserve leap days', () => {
  const today = '2026-12-13';
  for (const input of ['12.12.2026', '31.4.2027', '29/02/2027', '31.13.2027', '00.01.2027', '']) {
    assert.equal(preferredDate(input, today), null);
  }
  assert.equal(preferredDate('13.12.2026', today), today);
  assert.equal(preferredDate('29/2/2028', today), '2028-02-29');
});
test('the same six help pages and all audience groups exist in each language', () => {
  assert.equal(topics.length, 6);
  assert.deepEqual(
    topics.filter((key) => key !== 'help'),
    Object.keys(documents),
  );
  for (const lang of ['cnr', 'en', 'tr', 'ru']) {
    for (const row of [...faq, ...Object.values(documents).flat()]) {
      assert.ok(row.body[lang]?.trim().length > 20);
      assert.ok(row.title[lang]?.trim());
    }
    for (const label of [...Object.values(titles), ...Object.values(ui)]) assert.ok(label[lang].trim());
    for (const group of groups) assert.ok(matches('', group, lang).length);
    assert.equal(matches('not-a-help-topic-999', 'all', lang).length, 0);
    assert.equal(matches('', 'all', lang).length, faq.length);
  }
});
test('FAQ search handles accents, multiple words and role scope', () => {
  assert.equal(matches('SIFREMI unuttum', 'account', 'tr').length, 1);
  assert.equal(matches('SIFREMI', 'provider', 'tr').length, 0);
  assert.ok(matches('Zasto', 'provider', 'cnr').length);
  assert.ok(matches('предложение', 'provider', 'ru').length);
  assert.ok(matches('share phone', 'all', 'en').length);
});

test('first sign in requests push access and later respects device or user choices', () => {
  assert.equal(pushDecision(null, undefined, false, true), 'ask');
  assert.equal(pushDecision('off', undefined, true, true), 'off');
  assert.equal(pushDecision('denied', undefined, false, true), 'settings');
  assert.equal(pushDecision('denied', true, false, true), 'ask');
  assert.equal(pushDecision('denied', true, false, false), 'settings');
  assert.equal(pushDecision('on', undefined, true, true), 'register');
});

test('one shared launch month ends at Montenegro midnight and does not start billing', () => {
  const terms = (iso) => offerTerms(Date.parse(iso));
  assert.equal(terms('2026-12-16T20:59:59Z').launch, false);
  assert.equal(terms('2026-12-16T21:00:00Z').launch, true);
  assert.equal(terms('2027-01-16T22:59:59Z').launch, true);
  assert.equal(terms('2027-01-16T23:00:00Z').launch, false);
  assert.match(terms('2027-01-17T00:00:00Z').detail.tr, /ücretsiz/);
  assert.deepEqual(
    offerPackages.map((p) => packagePrice(p.price, 'tr')),
    ['7,50 €', '20 €', '36 €'],
  );
});
test('approved callback locations only accept one PKCE code and never session tokens', () => {
  const code = '11111111-2222-3333-4444-555555555555';
  assert.equal(parseMailLink(appLink(code)), code);
  assert.equal(parseMailLink(callbackUrl('recovery', 'tr') + '&code=' + code), code);
  for (const value of [
    'https://external.invalid/?code=' + code,
    siteCallback + '?code=' + code + '&code=' + code,
    siteCallback + '?code=' + code + '#access_token=bad',
    appLink(code) + '&error=expired',
    'priskoci://auth/other?code=' + code,
    'priskoci://auth/return#access_token=bad',
  ])
    assert.equal(parseMailLink(value), null);
  assert.equal(mailCode('1234'), null);
});
