import { pushDecision } from '../src/pushPolicy.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { localDay, preferredDate } from '../src/dates.ts';
import { groups, topics, titles, ui } from '../../src/help/topics.ts';
import { registerHooks } from 'node:module';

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
