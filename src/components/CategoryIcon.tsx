import {
  Zap, Wrench, Hammer, PaintRoller, Sparkles, Truck, Microwave,
  Trees, Thermometer, HardHat, type LucideIcon,
} from 'lucide-react';
import type { CategoryKey } from '@/constants';

export const categoryIcons: Record<CategoryKey, LucideIcon> = {
  electrical: Zap,
  plumbing: Wrench,
  carpentry: Hammer,
  painting: PaintRoller,
  cleaning: Sparkles,
  moving: Truck,
  appliance: Microwave,
  gardening: Trees,
  hvac: Thermometer,
  construction: HardHat,
};

export function CategoryIcon({ category, className }: { category: string; className?: string }) {
  const Icon = categoryIcons[category as CategoryKey] ?? Sparkles;
  return <Icon className={className} />;
}
