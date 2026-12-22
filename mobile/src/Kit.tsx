import { urgent } from '../../src/help/emergency';
import { copyUI as design } from '../../src/help/design';
import mark from '../assets/mark.png';
import assetElectrical from '../../public/services/electrical.webp';
import assetPlumbing from '../../public/services/plumbing.webp';
import assetCarpentry from '../../public/services/carpentry.webp';
import assetPainting from '../../public/services/painting.webp';
import assetCleaning from '../../public/services/cleaning.webp';
import assetMoving from '../../public/services/moving.webp';
import assetAppliance from '../../public/services/appliance.webp';
import assetGardening from '../../public/services/gardening.webp';
import assetHvac from '../../public/services/hvac.webp';
import assetConstruction from '../../public/services/construction.webp';
import assetHome from '../assets/House.png';
import assetRequests from '../assets/BriefcaseBusiness.png';
import assetMessages from '../assets/MessageCircle.png';
import assetOffers from '../assets/FileText.png';
import assetReviews from '../assets/Star.png';
import assetProfile from '../assets/UserRound.png';
import assetSearch from '../assets/Search.png';
import assetLanguage from '../assets/Globe.png';
import assetRight from '../assets/ChevronRight.png';
import assetCity from '../assets/MapPin.png';
import assetHelp from '../assets/CircleHelp.png';
import assetArrow from '../assets/ArrowRight.png';
import assetClose from '../assets/X.png';
import assetCheck from '../assets/Check.png';
import assetPlus from '../assets/Plus.png';
import assetBack from '../assets/ArrowLeft.png';
import assetBook from '../assets/BookOpen.png';
import { useOfferTerms } from '../../src/help/useOfferTerms';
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
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { menuText, text, type Language } from './translations';
import { ui } from '../../src/help/topics';

export const serviceImages: Record<string, number> = {
  electrical: assetElectrical,
  plumbing: assetPlumbing,
  carpentry: assetCarpentry,
  painting: assetPainting,
  cleaning: assetCleaning,
  moving: assetMoving,
  appliance: assetAppliance,
  gardening: assetGardening,
  hvac: assetHvac,
  construction: assetConstruction,
};
const icons = {
  wallet: assetOffers,
  home: assetHome,
  requests: assetRequests,
  messages: assetMessages,
  offers: assetOffers,
  reviews: assetReviews,
  profile: assetProfile,
  search: assetSearch,
  language: assetLanguage,
  right: assetRight,
  city: assetCity,
  help: assetHelp,
  arrow: assetArrow,
  close: assetClose,
  check: assetCheck,
  plus: assetPlus,
  back: assetBack,
  book: assetBook,
};
export type Tab = 'home' | 'requests' | 'offers' | 'messages' | 'reviews' | 'profile' | 'wallet';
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
  emergency,
}: {
  emergency: () => void;
  lang: Language;
  change: (l: Language) => void;
  help: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View style={k.top}>
      <Image source={mark} style={{ width: 34, height: 34, borderRadius: 10 }} />
      <Text style={k.brand} numberOfLines={1} adjustsFontSizeToFit>
        PRISKOČI<Text style={{ color: '#b87854' }}>.</Text>
      </Text>
      <Pressable accessibilityRole="button" accessibilityLabel={urgent.title[lang]} onPress={emergency}
        style={{minHeight:44,justifyContent:'center'}}>
        <Text style={{color:'#90421d',fontSize:13,fontWeight:'700',backgroundColor:'#fff1e5',padding:7,borderRadius:10}}>{urgent.short[lang]}</Text>
      </Pressable>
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
  unread,
  role,
  tab,
  lang,
  go,
}: {
  role: Role;
  unread: number;
  tab: Tab;
  lang: Language;
  go: (tab: Tab) => void;
}) {
  const t = copy[lang];
  const order: Tab[] =
    role === 'provider'
      ? ['requests', 'offers', 'messages', 'wallet', 'profile']
      : ['home', 'requests', 'messages', 'reviews', 'profile'];
  return (
    <View style={k.nav} accessibilityRole="tablist">
      {order.map((key) => {
        const label =
          key === 'wallet'
            ? design.wallet[lang]
            : key === 'home'
              ? menuText[lang].home
              : key === 'requests' && role === 'provider'
                ? t.jobs
                : t[key];
        const selected = key === tab;
        return (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => go(key)}
            style={({ pressed }) => [k.tab, selected && { backgroundColor: '#e0efe6' }, pressed && k.pressed]}
          >
            <View>
              {key === 'wallet' ? (
                <View
                  style={{
                    width: 21,
                    height: 17,
                    marginVertical: 2,
                    borderWidth: 1.8,
                    borderRadius: 4,
                    borderColor: selected ? '#163d31' : '#62766c',
                  }}
                >
                  <View
                    style={{
                      width: 9,
                      height: 7,
                      borderWidth: 1.5,
                      borderRadius: 2,
                      position: 'absolute',
                      right: -2,
                      top: 3,
                      borderColor: selected ? '#163d31' : '#62766c',
                      backgroundColor: selected ? '#e0efe6' : 'white',
                    }}
                  />
                </View>
              ) : (
                <Icon name={key} color={selected ? '#163d31' : '#62766c'} size={21} />
              )}
              {key === 'messages' && unread > 0 && (
                <View style={k.count}>
                  <Text style={{ fontSize: 10, fontWeight: '800', color: 'white' }}>
                    {unread > 99 ? '99+' : unread}
                  </Text>
                </View>
              )}
            </View>
            <Text
              style={[k.tabText, selected && { color: '#183c30' }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Welcome({ lang, login, signup }: { lang: Language; login: () => void; signup: () => void }) {
  const terms = useOfferTerms();
  const m = menuText[lang];
  const { fontScale } = useWindowDimensions();
  const [space, setSpace] = useState({ width: 0, height: 0 });
  const [showSteps, setShowSteps] = useState(false);
  const compact = space.height < 640 * Math.max(1, fontScale) || space.width < 350 * Math.max(1, fontScale);
  const steps = [m.step1, m.step2, m.step3].map((step, i) => (
    <View style={[k.row, { marginVertical: 3 }]} key={step}>
      <Text style={k.number}>{'0' + (i + 1)}</Text>
      <Text style={[k.body, { flex: 1 }]}>{step}</Text>
    </View>
  ));
  return (
    <View
      style={k.welcome}
      onLayout={({ nativeEvent: { layout } }) => setSpace({ width: layout.width, height: layout.height })}
    >
      <View style={k.cover}>
        <Image
          source={serviceImages.carpentry}
          style={{ width: '100%', height: '100%' }}
          resizeMode="cover"
        />
      </View>
      <View style={k.panel}>
        <Text style={k.heroTitle} numberOfLines={3} adjustsFontSizeToFit maxFontSizeMultiplier={1.3}>
          {m.intro}
        </Text>
        {terms.launch && (
          <Text
            maxFontSizeMultiplier={1.4}
            style={{
              color: '#285848',
              fontSize: 13,
              fontWeight: '600',
              textAlign: 'center',
              marginBottom: 8,
            }}
          >
            {terms.title[lang]}
            {'\n'}
            {terms.period[lang]}
          </Text>
        )}
        <Pressable
          accessibilityRole="button"
          onPress={login}
          style={({ pressed }) => [k.action, pressed && k.pressed]}
        >
          <Text style={k.actionText} maxFontSizeMultiplier={1.6}>
            {m.start}
          </Text>
          <Icon name="arrow" color="white" />
        </Pressable>
        <Pressable accessibilityRole="button" onPress={signup} style={k.touch}>
          <Text style={k.label} maxFontSizeMultiplier={1.6}>
            {text(lang).createAccount}
          </Text>
        </Pressable>
        {compact ? (
          <Pressable accessibilityRole="button" onPress={() => setShowSteps(true)} style={k.touch}>
            <Text style={k.label} maxFontSizeMultiplier={1.6}>
              {m.how}
            </Text>
          </Pressable>
        ) : (
          <>
            <Text style={[k.heading, { marginVertical: 6 }]}>{m.how}</Text>
            {steps}
          </>
        )}
      </View>
      {showSteps && (
        <Sheet title={m.how} label={text(lang).back} close={() => setShowSteps(false)}>
          <ScrollView bounces={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 16 }}>
            {steps}
          </ScrollView>
        </Sheet>
      )}
    </View>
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
    paddingHorizontal: 12,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  brand: { fontSize: 22, fontWeight: '900', letterSpacing: -0.9, flex: 1, color: '#16392f' },
  count: {
    position: 'absolute',
    top: -7,
    right: -14,
    minWidth: 18,
    height: 18,
    borderRadius: 12,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#a9512f',
    borderColor: 'white',
    borderWidth: 1,
  },
  nav: {
    flexDirection: 'row',
    paddingHorizontal: 8,
    paddingVertical: 7,
    gap: 3,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#dee8e1',
    shadowColor: '#19372d',
    shadowOpacity: 0.045,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: -3 },
    elevation: 4,
  },
  tab: {
    flex: 1,
    minHeight: 56,
    paddingVertical: 6,
    gap: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
  },
  active: { backgroundColor: '#245443' },
  tabText: { fontSize: 12, fontWeight: '600', color: '#576f64' },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(10,32,27,0.38)' },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '89%',
    overflow: 'hidden',
  },
  welcome: {
    flex: 1,
    backgroundColor: '#f6f8f4',
    padding: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cover: { flex: 1, width: '100%', maxWidth: 620, maxHeight: 440, borderRadius: 27, overflow: 'hidden' },
  panel: {
    backgroundColor: 'white',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 28,
    marginTop: -22,
    shadowColor: '#244d3d',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
    alignSelf: 'center',
    width: '100%',
    maxWidth: 620,
  },
  heroTitle: {
    color: '#15392d',
    fontSize: 26,
    lineHeight: 33,
    fontWeight: '800',
    letterSpacing: -1.1,
    marginBottom: 12,
  },
  action: {
    minHeight: 52,
    borderRadius: 15,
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
    backgroundColor: '#f6ead9',
    padding: 6,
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
