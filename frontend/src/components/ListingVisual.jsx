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
    bg: 'from-[#1C1917] via-[#261B18] to-[#3B1812]',
    badge: 'Твёрдое топливо',
    accent: 'text-orange-300',
  },
  grocery: {
    icon: ShoppingBag,
    bg: 'from-[#102A22] via-[#13352B] to-[#0D231E]',
    badge: 'Ритейл · Бирге+ / Азия',
    accent: 'text-emerald-300',
  },
  building: {
    icon: Building2,
    bg: 'from-[#11272B] via-[#13302D] to-[#111C24]',
    badge: 'Девелопмент · Эко-ЖК',
    accent: 'text-teal-300',
  },
  cement: {
    icon: Package,
    bg: 'from-[#211F1D] via-[#28231E] to-[#332417]',
    badge: 'Стройматериалы',
    accent: 'text-amber-300',
  },
  tires: {
    icon: Wrench,
    bg: 'from-[#191E24] via-[#1E232B] to-[#15181E]',
    badge: 'Автотовары',
    accent: 'text-amber-300',
  },
  laptop: {
    icon: Laptop,
    bg: 'from-[#0F2922] via-[#12332C] to-[#0E2024]',
    badge: 'Вторая жизнь IT',
    accent: 'text-emerald-300',
  },
  bike: {
    icon: Bike,
    bg: 'from-[#112D21] via-[#143829] to-[#0F2622]',
    badge: 'Эко-транспорт',
    accent: 'text-lime-300',
  },
  phone: {
    icon: Smartphone,
    bg: 'from-[#102A2E] via-[#133336] to-[#0E2026]',
    badge: 'Б/у смартфон',
    accent: 'text-teal-300',
  },
  generator: {
    icon: Zap,
    bg: 'from-[#2D1D12] via-[#361E14] to-[#2B1414]',
    badge: 'Бензотехника',
    accent: 'text-amber-300',
  },
  table: {
    icon: Package,
    bg: 'from-[#152B1E] via-[#1A3322] to-[#132319]',
    badge: 'Мебель б/у',
    accent: 'text-emerald-300',
  },
  scooter: {
    icon: Zap,
    bg: 'from-[#102E24] via-[#13382D] to-[#0F2524]',
    badge: 'Электротранспорт',
    accent: 'text-emerald-200',
  },
  jacket: {
    icon: Shirt,
    bg: 'from-[#132233] via-[#18273B] to-[#131B29]',
    badge: 'Одежда',
    accent: 'text-sky-300',
  },
  plant: {
    icon: Trees,
    bg: 'from-[#122E1D] via-[#173923] to-[#0E2418]',
    badge: 'Озеленение',
    accent: 'text-lime-300',
  },
  custom: {
    icon: Sparkles,
    bg: 'from-[#102B22] via-[#14362B] to-[#0E231F]',
    badge: 'Покупка в партнёре',
    accent: 'text-emerald-300',
  },
};

export function ListingVisual({ imageKey, category, compact = false }) {
  const cfg = VISUAL_MAP[imageKey] || VISUAL_MAP.custom;
  const Icon = cfg.icon;

  if (compact) {
    return (
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${cfg.bg} text-white ring-1 ring-white/10`}
      >
        <Icon className={`h-5 w-5 ${cfg.accent}`} />
      </div>
    );
  }

  return (
    <div
      className={`relative flex h-56 w-full flex-col items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br ${cfg.bg} text-white ring-1 ring-white/10`}
    >
      <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full bg-emerald-400/10 blur-2xl" />
      <div className="absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-black/35 blur-2xl" />
      <Icon className={`h-20 w-20 ${cfg.accent} drop-shadow-md`} strokeWidth={1.6} />
      <span className="mt-3 rounded-full border border-white/10 bg-black/35 px-3 py-1 text-xs font-medium tracking-wide text-[#E6F0EC] backdrop-blur-sm">
        {category || cfg.badge}
      </span>
    </div>
  );
}
