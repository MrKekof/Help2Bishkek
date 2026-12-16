import React from 'react';
import {
  Bike,
  Building2,
  Flame,
  Laptop,
  Package,
  Shirt,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Trees,
  Wrench,
  Zap,
} from 'lucide-react';

const VISUAL_MAP = {
  coal: {
    icon: Flame,
    bg: 'from-slate-800 via-zinc-800 to-orange-950',
    badge: 'Твёрдое топливо',
    accent: 'text-orange-300',
  },
  grocery: {
    icon: ShoppingBag,
    bg: 'from-emerald-600 via-green-700 to-teal-900',
    badge: 'Ритейл · Бирге+ / Азия',
    accent: 'text-emerald-200',
  },
  building: {
    icon: Building2,
    bg: 'from-teal-700 via-emerald-800 to-slate-900',
    badge: 'Девелопмент · Эко-ЖК',
    accent: 'text-teal-200',
  },
  cement: {
    icon: Package,
    bg: 'from-stone-700 via-slate-800 to-amber-950',
    badge: 'Стройматериалы',
    accent: 'text-amber-200',
  },
  tires: {
    icon: Wrench,
    bg: 'from-slate-700 via-slate-800 to-zinc-900',
    badge: 'Автотовары',
    accent: 'text-amber-300',
  },
  laptop: {
    icon: Laptop,
    bg: 'from-emerald-600 via-teal-700 to-emerald-900',
    badge: 'Вторая жизнь IT',
    accent: 'text-emerald-200',
  },
  bike: {
    icon: Bike,
    bg: 'from-green-600 via-emerald-600 to-teal-800',
    badge: 'Эко-транспорт',
    accent: 'text-lime-200',
  },
  phone: {
    icon: Smartphone,
    bg: 'from-teal-600 via-emerald-700 to-cyan-900',
    badge: 'Б/у смартфон',
    accent: 'text-teal-200',
  },
  generator: {
    icon: Zap,
    bg: 'from-amber-700 via-orange-800 to-red-900',
    badge: 'Бензотехника',
    accent: 'text-amber-200',
  },
  table: {
    icon: Package,
    bg: 'from-emerald-700 via-green-700 to-lime-900',
    badge: 'Мебель б/у',
    accent: 'text-emerald-200',
  },
  scooter: {
    icon: Zap,
    bg: 'from-green-500 via-emerald-600 to-teal-700',
    badge: 'Электротранспорт',
    accent: 'text-emerald-100',
  },
  jacket: {
    icon: Shirt,
    bg: 'from-sky-600 via-indigo-700 to-slate-800',
    badge: 'Одежда',
    accent: 'text-sky-200',
  },
  plant: {
    icon: Trees,
    bg: 'from-green-600 via-lime-700 to-emerald-900',
    badge: 'Озеленение',
    accent: 'text-lime-200',
  },
  custom: {
    icon: Sparkles,
    bg: 'from-emerald-600 via-green-700 to-teal-900',
    badge: 'Покупка в партнёре',
    accent: 'text-emerald-200',
  },
};

export function ListingVisual({ imageKey, category, compact = false }) {
  const cfg = VISUAL_MAP[imageKey] || VISUAL_MAP.custom;
  const Icon = cfg.icon;

  if (compact) {
    return (
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${cfg.bg} text-white shadow-sm`}
      >
        <Icon className={`h-5 w-5 ${cfg.accent}`} />
      </div>
    );
  }

  return (
    <div
      className={`relative flex h-56 w-full flex-col items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br ${cfg.bg} text-white shadow-inner`}
    >
      <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full bg-white/10 blur-xl" />
      <div className="absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-black/20 blur-xl" />
      <Icon className={`h-20 w-20 ${cfg.accent} drop-shadow-md`} strokeWidth={1.6} />
      <span className="mt-3 rounded-full bg-black/25 px-3 py-1 text-xs font-medium tracking-wide text-white/95 backdrop-blur-sm">
        {category || cfg.badge}
      </span>
    </div>
  );
}
