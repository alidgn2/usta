import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { menuText, text, type Language } from './translations';
import { ui } from '../../src/help/topics';

export const serviceImages: Record<string, number> = {
  electrical: require('../../public/services/electrical.webp'),
  plumbing: require('../../public/services/plumbing.webp'),
  carpentry: require('../../public/services/carpentry.webp'),
  painting: require('../../public/services/painting.webp'),
  cleaning: require('../../public/services/cleaning.webp'),
  moving: require('../../public/services/moving.webp'),
  appliance: require('../../public/services/appliance.webp'),
  gardening: require('../../public/services/gardening.webp'),
  hvac: require('../../public/services/hvac.webp'),
  construction: require('../../public/services/construction.webp'),
};
const icons = {
  home: require('../assets/House.png'),
  requests: require('../assets/BriefcaseBusiness.png'),
  messages: require('../assets/MessageCircle.png'),
  offers: require('../assets/FileText.png'),
  reviews: require('../assets/Star.png'),
  profile: require('../assets/UserRound.png'),
  search: require('../assets/Search.png'),
  language: require('../assets/Globe.png'),
  right: require('../assets/ChevronRight.png'),
  city: require('../assets/MapPin.png'),
  help: require('../assets/CircleHelp.png'),
  arrow: require('../assets/ArrowRight.png'),
  close: require('../assets/X.png'),
  check: require('../assets/Check.png'),
  plus: require('../assets/Plus.png'),
  back: require('../assets/ArrowLeft.png'),
  book: require('../assets/BookOpen.png'),
};
export type Tab = 'home' | 'requests' | 'offers' | 'messages' | 'reviews' | 'profile';
export type Role = 'customer' | 'provider';
const languages = { cnr: 'Crnogorski', tr: 'Türkçe', en: 'English', ru: 'Русский' };
export const copy = {
  cnr: {
    startRole: 'Koji profil prvo želite da koristite?',
    switchLater: 'Kasnije možete promijeniti profil na istom nalogu.',
    search: 'Posao, usluga ili grad',
    jobs: 'Poslovi',
    requests: 'Oglasi',
    reviews: 'Ocjene',
    offers: 'Ponude',
    messages: 'Poruke',
    profile: 'Profil',
    more: 'Prikaži sve',
    language: 'Jezik',
    choose: 'Šta vam je potrebno?',
    sent: 'Ponuda poslata',
    day: 'Željeni datum',
    noMatches: 'Nema takvih oglasa.',
    clear: 'Poništi filtere',
    dateError: 'Unesite današnji ili budući datum u formatu DD.MM.GGGG.',
    phone: 'Broj će vidjeti odgovarajući majstori i prije slanja ponude.',
  },
  tr: {
    startRole: 'Hangi panelle başlamak istersiniz?',
    switchLater: 'Daha sonra aynı hesapla profilinizden panel değiştirebilirsiniz.',
    search: 'İş, hizmet veya şehir ara',
    jobs: 'Fırsatlar',
    requests: 'İlanlar',
    reviews: 'Yorumlar',
    offers: 'Teklifler',
    messages: 'Mesajlar',
    profile: 'Profil',
    more: 'Tümünü gör',
    language: 'Dil',
    choose: 'Hangi hizmete ihtiyacın var?',
    sent: 'Teklif verildi',
    day: 'Tercih edilen tarih',
    noMatches: 'Eşleşen ilan yok.',
    clear: 'Filtreleri temizle',
    dateError: 'Bugün veya sonrası için GG.AA.YYYY biçiminde bir tarih girin.',
    phone: 'Eşleşen ustalar teklif vermeden önce de numaranızı görür.',
  },
  en: {
    startRole: 'How would you like to start?',
    switchLater: 'You can switch roles later from your profile with the same account.',
    search: 'Find a job, service or city',
    jobs: 'Jobs',
    requests: 'Requests',
    reviews: 'Reviews',
    offers: 'Offers',
    messages: 'Chats',
    profile: 'Profile',
    more: 'View all',
    language: 'Language',
    choose: 'What do you need?',
    sent: 'Offer sent',
    day: 'Preferred date',
    noMatches: 'No matching requests.',
    clear: 'Clear filters',
    dateError: 'Enter today or a future date as DD.MM.YYYY.',
    phone: 'Matching providers can see your number even before they send an offer.',
  },
  ru: {
    startRole: 'С какой роли хотите начать?',
    switchLater: 'Позже вы сможете сменить роль в профиле без создания второго аккаунта.',
    search: 'Работа, услуга или город',
    jobs: 'Заказы',
    requests: 'Заявки',
    reviews: 'Отзывы',
    offers: 'Отклики',
    messages: 'Чаты',
    profile: 'Профиль',
    more: 'Показать все',
    language: 'Язык',
    choose: 'Что вам нужно?',
    sent: 'Отклик отправлен',
    day: 'Желаемая дата',
    noMatches: 'Нет подходящих заявок.',
    clear: 'Сбросить фильтры',
    dateError: 'Укажите сегодня или будущую дату в формате ДД.ММ.ГГГГ.',
    phone: 'Подходящие мастера увидят номер ещё до отклика.',
  },
};

export function Icon({
  name,
  size = 21,
  color = '#285647',
}: {
  name: keyof typeof icons;
  size?: number;
  color?: string;
}) {
  return (
    <Image accessible={false} source={icons[name]} style={{ width: size, height: size, tintColor: color }} />
  );
}

export function useReducedMotion() {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (active) setReduced(value);
    });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);
  return reduced;
}

export function Scene({ page, children }: { page: string; children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduced) {
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    const animation = Animated.timing(progress, { toValue: 1, duration: 180, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [page, progress, reduced]);
  return (
    <Animated.View
      style={{
        flex: 1,
        opacity: progress,
        transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }],
      }}
    >
      {children}
    </Animated.View>
  );
}

export function Sheet({
  title,
  close,
  label,
  children,
  back,
}: {
  title: string;
  close: () => void;
  label: string;
  children: React.ReactNode;
  back?: () => void;
}) {
  const reduced = useReducedMotion();
  return (
    <Modal visible transparent animationType={reduced ? 'none' : 'slide'} onRequestClose={back ?? close}>
      <View style={k.backdrop}>
        <Pressable
          accessibilityLabel={label}
          accessibilityRole="button"
          onPress={close}
          style={StyleSheet.absoluteFill}
        />
        <SafeAreaView edges={['bottom', 'left', 'right']} style={k.sheet} accessibilityViewIsModal>
          <View style={[k.row, { paddingLeft: back ? 6 : 22, paddingRight: 8, paddingVertical: 10 }]}>
            {back && (
              <Pressable style={k.touch} accessibilityRole="button" accessibilityLabel={label} onPress={back}>
                <Icon name="back" />
              </Pressable>
            )}
            <Text accessibilityRole="header" style={[k.heading, { flex: 1 }]}>
              {title}
            </Text>
            <Pressable accessibilityLabel={label} accessibilityRole="button" style={k.touch} onPress={close}>
              <Icon name="close" />
            </Pressable>
          </View>
          {children}
        </SafeAreaView>
      </View>
    </Modal>
  );
}

export function TopBar({
  lang,
  change,
  help,
}: {
  lang: Language;
  change: (l: Language) => void;
  help: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View style={k.top}>
      <Image source={require('../assets/mark.png')} style={{ width: 34, height: 34, borderRadius: 10 }} />
      <Text style={k.brand} numberOfLines={1} adjustsFontSizeToFit>
        PRISKOČI<Text style={{ color: '#b87854' }}>.</Text>
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={ui.center[lang]}
        style={k.touch}
        onPress={help}
      >
        <Icon name="help" />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={copy[lang].language + ', ' + languages[lang]}
        style={[k.row, { minHeight: 46, gap: 5 }]}
        onPress={() => setOpen(true)}
      >
        <Icon name="language" size={18} />
        <Text style={k.label}>{lang === 'cnr' ? 'ME' : lang.toUpperCase()}</Text>
      </Pressable>
      {open && (
        <Sheet title={copy[lang].language} label={text(lang).back} close={() => setOpen(false)}>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 16 }}>
            {(Object.keys(languages) as Language[]).map((key) => (
              <Pressable
                key={key}
                onPress={() => {
                  change(key);
                  setOpen(false);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: key === lang }}
                style={k.line}
              >
                <Text style={k.label}>{languages[key]}</Text>
                {key === lang && <Icon name="check" />}
              </Pressable>
            ))}
          </ScrollView>
        </Sheet>
      )}
    </View>
  );
}

export function Tabs({
  role,
  tab,
  lang,
  go,
}: {
  role: Role;
  tab: Tab;
  lang: Language;
  go: (tab: Tab) => void;
}) {
  const t = copy[lang];
  const order: Tab[] =
    role === 'provider'
      ? ['requests', 'offers', 'messages', 'home', 'profile']
      : ['home', 'requests', 'messages', 'reviews', 'profile'];
  return (
    <View style={k.nav} accessibilityRole="tablist">
      {order.map((key) => {
        const label =
          key === 'home' ? menuText[lang].home : key === 'requests' && role === 'provider' ? t.jobs : t[key];
        const selected = key === tab;
        return (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => go(key)}
            style={({ pressed }) => [k.tab, selected && k.active, pressed && k.pressed]}
          >
            <Icon name={key} color={selected ? '#fff' : '#486a5e'} size={20} />
            <Text style={[k.tabText, selected && { color: '#fff' }]} numberOfLines={1} adjustsFontSizeToFit>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Welcome({ lang, login, signup }: { lang: Language; login: () => void; signup: () => void }) {
  const m = menuText[lang];
  return (
    <ScrollView contentContainerStyle={k.welcome} showsVerticalScrollIndicator={false}>
      <Image source={serviceImages.carpentry} style={k.cover} resizeMode="cover" />
      <View style={k.panel}>
        <Text style={k.heroTitle}>{m.intro}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={login}
          style={({ pressed }) => [k.action, pressed && k.pressed]}
        >
          <Text style={k.actionText}>{m.start}</Text>
          <Icon name="arrow" color="white" />
        </Pressable>
        <Pressable accessibilityRole="button" onPress={signup} style={[k.touch, { marginTop: 5 }]}>
          <Text style={k.label}>{text(lang).createAccount}</Text>
        </Pressable>
        <Text style={[k.heading, { marginTop: 18, marginBottom: 10 }]}>{m.how}</Text>
        {[m.step1, m.step2, m.step3].map((step, i) => (
          <View style={[k.row, { marginVertical: 5 }]} key={step}>
            <Text style={k.number}>{'0' + (i + 1)}</Text>
            <Text style={[k.body, { flex: 1 }]}>{step}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

export const k = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    minHeight: 54,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderColor: '#e4eee8',
  },
  label: { fontSize: 15, fontWeight: '700', color: '#245443' },
  body: { fontSize: 15, color: '#426658', lineHeight: 22 },
  heading: { fontSize: 19, fontWeight: '800', color: '#16392f', letterSpacing: -0.45 },
  pressed: { opacity: 0.74, transform: [{ scale: 0.98 }] },
  touch: { minWidth: 44, minHeight: 46, justifyContent: 'center', alignItems: 'center' },
  top: {
    backgroundColor: 'white',
    paddingHorizontal: 18,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  brand: { fontSize: 22, fontWeight: '900', letterSpacing: -0.9, flex: 1, color: '#16392f' },
  nav: {
    flexDirection: 'row',
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderColor: '#dbe8e2',
    paddingHorizontal: 7,
    paddingVertical: 7,
    gap: 2,
  },
  tab: {
    flex: 1,
    minHeight: 56,
    paddingVertical: 6,
    gap: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
  },
  active: { backgroundColor: '#245443' },
  tabText: { fontSize: 12, fontWeight: '600', color: '#47665c' },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(10,32,27,0.38)' },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '89%',
    overflow: 'hidden',
  },
  welcome: { flexGrow: 1, backgroundColor: '#fff' },
  cover: { width: '100%', aspectRatio: 1.45, maxHeight: 345 },
  panel: {
    backgroundColor: 'white',
    padding: 24,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    marginTop: -25,
    alignSelf: 'center',
    width: '100%',
    maxWidth: 620,
  },
  heroTitle: {
    color: '#15392d',
    fontSize: 35,
    lineHeight: 41,
    fontWeight: '800',
    letterSpacing: -1.1,
    marginBottom: 20,
  },
  action: {
    minHeight: 54,
    borderRadius: 16,
    backgroundColor: '#245443',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  actionText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  number: {
    color: '#25533f',
    fontWeight: '800',
    fontSize: 13,
    backgroundColor: '#e5f0ea',
    padding: 8,
    borderRadius: 11,
    overflow: 'hidden',
  },
  field: { flex: 1, color: '#193e32', fontSize: 15, minHeight: 48 },
  search: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    paddingHorizontal: 12,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#c9dbd0',
    backgroundColor: '#fff',
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: '#e8f1ec',
  },
});
