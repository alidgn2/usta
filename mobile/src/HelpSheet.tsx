import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { documents, matches } from '../../src/help/content';
import { groups, topics, titles, ui, type Group, type Topic } from '../../src/help/topics';
import { text, type Language } from './translations';
import { Icon, k, Sheet } from './Kit';

export function HelpSheet({ lang, initial, close }: { lang: Language; initial: Topic; close: () => void }) {
  const [topic, setTopic] = useState(initial);
  const [group, setGroup] = useState<Group>('all');
  const [query, setQuery] = useState('');
  const [opened, setOpened] = useState('');
  const results = matches(query, group, lang);
  return (
    <Sheet
      title={topic === 'help' ? ui.center[lang] : titles[topic][lang]}
      label={text(lang).back}
      close={close}
      back={topic === 'help' ? undefined : () => setTopic('help')}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flexShrink: 1 }}
      >
        <ScrollView
          key={topic}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 28 }}
        >
          {topic === 'help' ? (
            <>
              <View style={k.search}>
                <Icon name="search" size={19} />
                <TextInput
                  style={k.field}
                  accessibilityLabel={ui.search[lang]}
                  placeholder={ui.search[lang]}
                  value={query}
                  onChangeText={setQuery}
                />
                {!!query && (
                  <Pressable
                    style={k.touch}
                    accessibilityRole="button"
                    accessibilityLabel={ui.clear[lang]}
                    onPress={() => setQuery('')}
                  >
                    <Icon name="close" size={17} />
                  </Pressable>
                )}
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 6, paddingVertical: 12 }}
              >
                {groups.map((item) => (
                  <Pressable
                    key={item}
                    accessibilityRole="button"
                    accessibilityState={{ selected: group === item }}
                    onPress={() => setGroup(item)}
                    style={[k.chip, group === item && k.active]}
                  >
                    <Text style={[k.label, group === item && { color: 'white' }]}>{ui[item][lang]}</Text>
                  </Pressable>
                ))}
              </ScrollView>
              {!results.length && <Text style={k.body}>{ui.none[lang]}</Text>}
              {results.map((q) => {
                const expanded = opened === q.title.cnr;
                return (
                  <View key={q.title.cnr}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ expanded }}
                      onPress={() => setOpened(expanded ? '' : q.title.cnr)}
                      style={k.line}
                    >
                      <Text style={[k.label, { flex: 1 }]}>{q.title[lang]}</Text>
                      <View style={{ transform: [{ rotate: expanded ? '270deg' : '90deg' }] }}>
                        <Icon name="right" size={17} />
                      </View>
                    </Pressable>
                    {expanded && (
                      <Text selectable style={[k.body, { paddingBottom: 16 }]}>
                        {q.body[lang]}
                      </Text>
                    )}
                  </View>
                );
              })}
              <View style={[k.row, { marginVertical: 18 }]}>
                <Icon name="book" />
                <Text style={k.heading}>PRISKOČI</Text>
              </View>
              {topics
                .filter((item) => item !== 'help')
                .map((item) => (
                  <Pressable
                    key={item}
                    onPress={() => setTopic(item)}
                    style={k.line}
                    accessibilityRole="button"
                  >
                    <Text style={[k.label, { flex: 1 }]}>{titles[item][lang]}</Text>
                    <Icon name="right" size={18} />
                  </Pressable>
                ))}
            </>
          ) : (
            <>
              <Text style={[k.body, { color: '#764618', backgroundColor: '#fff4e5', padding: 14 }]}>
                {ui.draft[lang]}
              </Text>
              {documents[topic].map((item) => (
                <View key={item.title.cnr} style={{ marginTop: 20 }}>
                  <Text accessibilityRole="header" style={[k.heading, { marginBottom: 7 }]}>
                    {item.title[lang]}
                  </Text>
                  <Text selectable style={k.body}>
                    {item.body[lang]}
                  </Text>
                </View>
              ))}
              {topic !== 'contact' && (
                <Pressable accessibilityRole="button" style={k.line} onPress={() => setTopic('contact')}>
                  <Text style={k.label}>{titles.contact[lang]}</Text>
                  <Icon name="right" />
                </Pressable>
              )}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Sheet>
  );
}
