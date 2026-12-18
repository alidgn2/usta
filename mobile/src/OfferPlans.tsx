import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  offerPackages,
  packageCount,
  packageFree,
  packageHeading,
  packagePrice,
  type Locale,
} from '../../src/help/topics';
import { useOfferTerms } from '../../src/help/useOfferTerms';
import { k } from './Kit';

export function OfferPlans({ lang, compact = false }: { lang: Locale; compact?: boolean }) {
  const [open, setOpen] = useState(!compact);
  const terms = useOfferTerms();
  if (!terms.launch && compact) return null;
  if (!compact)
    return (
      <View style={{ gap: 14, paddingBottom: 28 }}>
        <View style={{ padding: 22, borderRadius: 22, backgroundColor: '#1e493a', gap: 10 }}>
          <Text style={{ color: 'white', fontSize: 24, fontWeight: '800' }}>{terms.title[lang]}</Text>
          {terms.launch && <Text style={{ color: '#d4ebdd' }}>{terms.period[lang]}</Text>}
          <Text style={{ color: 'white', fontSize: 16 }}>{terms.fee[lang]} · 0 €</Text>
        </View>
        {terms.launch && (
          <>
            <Text style={k.heading}>{packageHeading[lang]}</Text>
            {offerPackages.map((p) => (
              <View
                key={p.count}
                style={[
                  k.row,
                  {
                    backgroundColor: 'white',
                    padding: 18,
                    borderRadius: 18,
                    borderWidth: 1,
                    borderColor: '#e0e9e4',
                  },
                ]}
              >
                <Text style={[k.label, { flex: 1 }]}>{packageCount(p.count)[lang]}</Text>
                <Text style={{ color: '#6c716a', textDecorationLine: 'line-through' }}>
                  {packagePrice(p.price, lang)}
                </Text>
                <Text style={k.heading}>0 €</Text>
              </View>
            ))}
          </>
        )}
        <Text style={k.body}>{terms.detail[lang]}</Text>
        <Text style={k.body}>{terms.note[lang]}</Text>
      </View>
    );
  return (
    <View style={{ backgroundColor: '#e4f0e8', borderRadius: 18, paddingHorizontal: 16, marginBottom: 12 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={[k.row, { paddingVertical: 13 }]}
        onPress={() => setOpen((v) => !v)}
      >
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: '#194637' }}>{terms.title[lang]}</Text>
          <Text style={{ fontSize: 13, color: '#305f50', marginTop: 3 }}>{terms.period[lang]}</Text>
        </View>
        <Text style={{ fontSize: 22, color: '#194637' }}>{open ? '−' : '+'}</Text>
      </Pressable>
      {open && (
        <View style={{ gap: 7, paddingBottom: 15 }}>
          <Text style={k.label}>{packageHeading[lang]}</Text>
          {offerPackages.map((p) => (
            <View
              key={p.count}
              style={[k.row, { backgroundColor: '#fff', borderRadius: 12, padding: 12, flexWrap: 'wrap' }]}
            >
              <Text style={[k.label, { flexGrow: 1 }]}>{packageCount(p.count)[lang]}</Text>
              <Text style={{ color: '#7c5a43', textDecorationLine: 'line-through' }}>
                {packagePrice(p.price, lang)}
              </Text>
              <Text style={{ fontSize: 19, fontWeight: '800', color: '#194637' }}>0 €</Text>
            </View>
          ))}
          <Text style={{ color: '#824828', fontWeight: '700' }}>{packageFree[lang]}</Text>
          <Text style={k.body}>{terms.detail[lang]}</Text>
        </View>
      )}
    </View>
  );
}
