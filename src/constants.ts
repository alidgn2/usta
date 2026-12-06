import type { Language } from '@/types';

export const CATEGORIES = [
  'electrical',
  'plumbing',
  'carpentry',
  'painting',
  'cleaning',
  'moving',
  'appliance',
  'gardening',
  'hvac',
  'construction',
] as const;

export type CategoryKey = (typeof CATEGORIES)[number];

export const CITIES = [
  'podgorica',
  'niksic',
  'bar',
  'budva',
  'kotor',
  'tivat',
  'hercegnovi',
  'cetinje',
] as const;

export type CityKey = (typeof CITIES)[number];

export const OFFER_FEE_EUR = 1.5;

export const DEFAULT_LANG: Language = 'cnr';

export const AVATAR_COLORS = [
  '#2e6150',
  '#3f7a63',
  '#5e9880',
  '#a96b46',
  '#c08454',
  '#8b5238',
  '#264e41',
  '#6f4330',
];
