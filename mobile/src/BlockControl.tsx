import React from 'react';
import { Alert, Keyboard, Pressable, Text, View } from 'react-native';
import { blockText as c, useBlocks, type Blocks } from '../../src/help/blocks';
import { supabase } from './supabase';
import { text, type Language } from './translations';
import { k } from './Kit';

export function BlockControl({
  lang,
  offer,
  name,
  blocks,
  after,
}: {
  lang: Language;
  offer: string;
  name: string;
  blocks: Blocks;
  after?: () => void;
}) {
  const own = blocks.forOffer(offer)?.block_id;
  const title = own ? c.unblock[lang] : c.block[lang];
  if (blocks.error)
    return (
      <Pressable accessibilityRole="button" style={k.touch} onPress={() => void blocks.refresh()}>
        <Text style={k.label}>{c.retry[lang]}</Text>
      </Pressable>
    );
  function confirm() {
    Keyboard.dismiss();
    Alert.alert(name + ' · ' + title, own ? c.undo[lang] : c.detail[lang], [
      { text: text(lang).no, style: 'cancel' },
      {
        text: title,
        style: own ? 'default' : 'destructive',
        onPress: async () => {
          if (await blocks.change(offer, own)) after?.();
          else Alert.alert(c.error[lang]);
        },
      },
    ]);
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title + ' · ' + name}
      style={[k.touch, { paddingHorizontal: 8 }]}
      disabled={!blocks.ready || blocks.busy}
      onPress={confirm}
    >
      <Text style={[k.label, { color: own ? '#245443' : '#973f26' }]}>{blocks.ready ? title : '…'}</Text>
    </Pressable>
  );
}

export function BlockList({ lang }: { lang: Language }) {
  const blocks = useBlocks(supabase);
  if (blocks.error)
    return (
      <Pressable accessibilityRole="button" style={k.touch} onPress={() => void blocks.refresh()}>
        <Text style={k.label}>
          {c.error[lang]} {c.retry[lang]}
        </Text>
      </Pressable>
    );
  return (
    <View style={{ paddingTop: 12 }}>
      {blocks.mine.length === 0 && <Text style={k.body}>{blocks.ready ? c.empty[lang] : '…'}</Text>}
      {blocks.mine.map((row) => (
        <View style={[k.row, { flexWrap: 'wrap' }]} key={row.block_id}>
          <Text style={[k.label, { flex: 1 }]}>{row.label}</Text>
          <BlockControl blocks={blocks} lang={lang} offer={row.offer_id} name={row.label ?? ''} />
        </View>
      ))}
    </View>
  );
}
