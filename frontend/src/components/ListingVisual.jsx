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
    bg: 'from-slate-800 via-zinc-800 to-orange-950 dark:from-[#1C1917] dark:via-[#261B18] dark:to-[#3B1812]',
    badge: 'Твёрдое топливо',
    accent: 'text-orange-300',
  },
  grocery: {
    icon: ShoppingBag,
    bg: 'from-emerald-600 via-green-700 to-teal-800 dark:from-[#102A22] dark:via-[#13352B] dark:to-[#0D231E]',
    badge: 'Ритейл · Бирге+ / Азия',
    accent: 'text-emerald-200 dark:text-emerald-300',
  },
  building: {
    icon: Building2,
    bg: 'from-teal-700 via-emerald-800 to-slate-900 dark:from-[#11272B] dark:via-[#13302D] dark:to-[#111C24]',
    badge: 'Девелопмент · Эко-ЖК',
    accent: 'text-teal-200 dark:text-teal-300',
  },
  cement: {
    icon: Package,
    bg: 'from-stone-700 via-slate-800 to-amber-950 dark:from-[#211F1D] dark:via-[#28231E] dark:to-[#332417]',
    badge: 'Стройматериалы',
    accent: 'text-amber-200 dark:text-amber-300',
  },
  tires: {
    icon: Wrench,
    bg: 'from-slate-700 via-slate-800 to-zinc-900 dark:from-[#191E24] dark:via-[#1E232B] dark:to-[#15181E]',
    badge: 'Автотовары',
    accent: 'text-amber-300',
  },
  laptop: {
    icon: Laptop,
    bg: 'from-emerald-600 via-teal-700 to-emerald-900 dark:from-[#0F2922] dark:via-[#12332C] dark:to-[#0E2024]',
    badge: 'Вторая жизнь IT',
    accent: 'text-emerald-200 dark:text-emerald-300',
  },
  bike: {
    icon: Bike,
    bg: 'from-green-600 via-emerald-600 to-teal-800 dark:from-[#112D21] dark:via-[#143829] dark:to-[#0F2622]',
    badge: 'Эко-транспорт',
    accent: 'text-lime-200 dark:text-lime-300',
  },
  phone: {
    icon: Smartphone,
    bg: 'from-teal-600 via-emerald-700 to-cyan-900 dark:from-[#102A2E] dark:via-[#133336] dark:to-[#0E2026]',
    badge: 'Б/у смартфон',
    accent: 'text-teal-200 dark:text-teal-300',
  },
  generator: {
    icon: Zap,
    bg: 'from-amber-700 via-orange-800 to-red-900 dark:from-[#2D1D12] dark:via-[#361E14] dark:to-[#2B1414]',
    badge: 'Бензотехника',
    accent: 'text-amber-200 dark:text-amber-300',
  },
  table: {
    icon: Package,
    bg: 'from-emerald-700 via-green-700 to-lime-900 dark:from-[#152B1E] dark:via-[#1A3322] dark:to-[#132319]',
    badge: 'Мебель б/у',
    accent: 'text-emerald-200 dark:text-emerald-300',
  },
  scooter: {
    icon: Zap,
    bg: 'from-green-500 via-emerald-600 to-teal-700 dark:from-[#102E24] dark:via-[#13382D] dark:to-[#0F2524]',
    badge: 'Электротранспорт',
    accent: 'text-emerald-100 dark:text-emerald-200',
  },
  jacket: {
    icon: Shirt,
    bg: 'from-sky-600 via-indigo-700 to-slate-800 dark:from-[#132233] dark:via-[#18273B] dark:to-[#131B29]',
    badge: 'Одежда',
    accent: 'text-sky-200 dark:text-sky-300',
  },
  plant: {
    icon: Trees,
    bg: 'from-green-600 via-lime-700 to-emerald-900 dark:from-[#122E1D] dark:via-[#173923] dark:to-[#0E2418]',
    badge: 'Озеленение',
    accent: 'text-lime-200 dark:text-lime-300',
  },
  custom: {
    icon: Sparkles,
    bg: 'from-emerald-600 via-green-700 to-teal-900 dark:from-[#102B22] dark:via-[#14362B] dark:to-[#0E231F]',
    badge: 'Покупка в партнёре',
    accent: 'text-emerald-200 dark:text-emerald-300',
  },
};

export function ListingVisual({ imageKey, category, compact = false }) {
  const cfg = VISUAL_MAP[imageKey] || VISUAL_MAP.custom;
  const Icon = cfg.icon;

  if (compact) {
    return (
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${cfg.bg} text-white shadow-xs ring-1 ring-black/5 dark:ring-white/10`}
      >
        <Icon className={`h-5 w-5 ${cfg.accent}`} />
      </div>
    );
  }

  return (
    <div
      className={`relative flex h-56 w-full flex-col items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br ${cfg.bg} text-white shadow-inner ring-1 ring-black/5 dark:ring-white/10`}
    >
      <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full bg-white/10 blur-2xl dark:bg-emerald-400/10" />
      <div className="absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-black/20 blur-2xl dark:bg-black/35" />
      <Icon className={`h-20 w-20 ${cfg.accent} drop-shadow-md`} strokeWidth={1.6} />
      <span className="mt-3 rounded-full border border-white/15 bg-black/30 px-3 py-1 text-xs font-medium tracking-wide text-white/95 backdrop-blur-sm">
        {category || cfg.badge}
      </span>
    </div>
  );
}
