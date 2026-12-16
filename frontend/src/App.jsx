import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  Cpu,
  Droplets,
  Leaf,
  MapPin,
  Plus,
  QrCode,
  ShieldCheck,
  Sparkles,
  Sprout,
  Store,
  Trees,
  Wind,
  X,
} from 'lucide-react';
import {
  analyzeEco,
  createPlanting,
  getDistricts,
  getListings,
  getMapData,
  previewListing,
  recommendPlants,
} from './api';
import { ListingVisual } from './components/ListingVisual';
import { BishkekMap } from './components/BishkekMap';

const SEED_COST_POINTS = 45;
const LOCAL_PLANTINGS_KEY = 'h2b_user_plantings_v1';

const IMPACT_STYLES = {
  HIGH_IMPACT: {
    badge: 'bg-red-100 text-red-800 border-red-200',
    panel: 'border-red-200 bg-gradient-to-br from-red-50/90 via-white to-orange-50/60',
    accent: 'text-red-700',
    icon: AlertTriangle,
  },
  NEUTRAL: {
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    panel: 'border-amber-200 bg-gradient-to-br from-amber-50/80 via-white to-yellow-50/50',
    accent: 'text-amber-700',
    icon: Sparkles,
  },
  ECO_FRIENDLY: {
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    panel: 'border-emerald-300 bg-gradient-to-br from-emerald-50 via-white to-green-50',
    accent: 'text-emerald-700',
    icon: CheckCircle2,
  },
};

function formatPrice(value) {
  if (value == null) return '0';
  return new Intl.NumberFormat('ru-RU').format(value);
}

function getListingKey(item) {
  if (!item) return '';
  return `${item.id || 0}:${item.title}:${item.priceKgs}`;
}

function findMatchingNursery(nurseries, districtName, plantName) {
  if (!nurseries || nurseries.length === 0) return null;
  const normalizedDistrict = (districtName || '').toLowerCase();
  const plantKeyword = (plantName || '').toLowerCase().split(/[\s(«]+/)[0];

  const scored = nurseries.map((n) => {
    let score = 0;
    const nDist = (n.district || '').toLowerCase();
    const nSeeds = (n.availableSeeds || '').toLowerCase();
    if (plantKeyword && nSeeds.includes(plantKeyword)) {
      score += 10;
    }
    if (
      normalizedDistrict &&
      (normalizedDistrict.includes(nDist) || nDist.includes(normalizedDistrict))
    ) {
      score += 5;
    } else if (
      (normalizedDistrict.includes('ак-орго') ||
        normalizedDistrict.includes('джал') ||
        normalizedDistrict.includes('ленин')) &&
      n.name.includes('Арча-Бешик')
    ) {
      score += 3;
    } else if (normalizedDistrict.includes('кок-жар') && n.name.includes('Ботанический')) {
      score += 3;
    }
    return { nursery: n, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0].nursery;
}

function loadLocalPlantings() {
  try {
    const raw = localStorage.getItem(LOCAL_PLANTINGS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalPlanting(item) {
  try {
    const current = loadLocalPlantings();
    const updated = [item, ...current].slice(0, 30);
    localStorage.setItem(LOCAL_PLANTINGS_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota errors
  }
}

function mergePlantings(serverPlantings, localPlantings) {
  const seen = new Set();
  const merged = [];
  for (const p of [...(localPlantings || []), ...(serverPlantings || [])]) {
    const key = `${p.authorName}|${Number(p.lat).toFixed(4)}|${Number(p.lng).toFixed(4)}|${p.plantName}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(p);
    }
  }
  return merged;
}

export default function App() {
  const [initialLoading, setInitialLoading] = useState(true);
  const [listings, setListings] = useState([]);
  const [selectedListing, setSelectedListing] = useState(null);
  const [ecoResult, setEcoResult] = useState(null);
  const [ecoLoading, setEcoLoading] = useState(false);

  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customDesc, setCustomDesc] = useState('');
  const [customPrice, setCustomPrice] = useState('4500');
  const [customDistrict, setCustomDistrict] = useState('ж/м Арча-Бешик');
  const [customError, setCustomError] = useState('');

  const [districts, setDistricts] = useState([]);
  const [selectedDistrict, setSelectedDistrict] = useState('ж/м Арча-Бешик');
  const [recommendations, setRecommendations] = useState([]);
  const [plantsLoading, setPlantsLoading] = useState(false);

  const [greenPointsTotal, setGreenPointsTotal] = useState(0);
  const [creditedKeys, setCreditedKeys] = useState(() => new Set());
  const [walletNotice, setWalletNotice] = useState('');
  const [coupon, setCoupon] = useState(null);

  const [mapData, setMapData] = useState({ nurseries: [], smogZones: [], plantings: [] });
  const [focusedNurseryRequest, setFocusedNurseryRequest] = useState(null);
  const [apiError, setApiError] = useState('');

  const [showApiModal, setShowApiModal] = useState(false);
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  const ribbonRef = useRef(null);
  const seedsSectionRef = useRef(null);
  const couponRef = useRef(null);
  const mapSectionRef = useRef(null);

  useEffect(() => {
    async function bootstrap() {
      try {
        const [listingItems, districtItems, initialMap] = await Promise.all([
          getListings(),
          getDistricts(),
          getMapData(),
        ]);
        setListings(listingItems);
        setDistricts(districtItems);
        setMapData({
          ...initialMap,
          plantings: mergePlantings(initialMap.plantings, loadLocalPlantings()),
        });

        if (listingItems.length > 0) {
          setSelectedListing(listingItems[0]);
        }
        if (districtItems.length > 0) {
          const defaultDist =
            districtItems.find((d) => d.name === 'ж/м Арча-Бешик')?.name || districtItems[0].name;
          setSelectedDistrict(defaultDist);
        }
      } catch (err) {
        setApiError(
          err.message ||
            'Не удалось подключиться к серверу H2B. Убедитесь, что backend запущен или обновляется.',
        );
      } finally {
        setInitialLoading(false);
      }
    }
    bootstrap();
  }, []);

  useEffect(() => {
    if (!selectedListing) return;
    let cancelled = false;
    async function runAnalysis() {
      setEcoLoading(true);
      try {
        const res = await analyzeEco({
          title: selectedListing.title,
          description: selectedListing.description,
          priceKgs: selectedListing.priceKgs,
        });
        if (!cancelled) {
          setEcoResult(res);
          const key = getListingKey(selectedListing);
          setCreditedKeys((prev) => {
            if (prev.size === 0 && !prev.has(key)) {
              const next = new Set(prev);
              next.add(key);
              setGreenPointsTotal((pts) => pts + res.ecoPoints);
              return next;
            }
            return prev;
          });
        }
      } catch (err) {
        if (!cancelled) setApiError(err.message);
      } finally {
        if (!cancelled) setEcoLoading(false);
      }
    }
    runAnalysis();
    return () => {
      cancelled = true;
    };
  }, [selectedListing]);

  useEffect(() => {
    if (!selectedDistrict) return;
    let cancelled = false;
    async function loadPlants() {
      setPlantsLoading(true);
      try {
        const items = await recommendPlants(selectedDistrict);
        if (!cancelled) {
          setRecommendations(items);
        }
      } catch (err) {
        if (!cancelled) setApiError(err.message);
      } finally {
        if (!cancelled) setPlantsLoading(false);
      }
    }
    loadPlants();
    return () => {
      cancelled = true;
    };
  }, [selectedDistrict]);

  const activeDistrictMeta = useMemo(
    () => districts.find((d) => d.name === selectedDistrict) || null,
    [districts, selectedDistrict],
  );

  const currentListingCredited = creditedKeys.has(getListingKey(selectedListing));

  function handleCreditCurrentPurchase() {
    if (!selectedListing || !ecoResult) return;
    const key = getListingKey(selectedListing);
    if (creditedKeys.has(key)) return;
    setCreditedKeys((prev) => {
      const next = new Set(prev);
      next.add(key);
      return next;
    });
    setGreenPointsTotal((prev) => prev + ecoResult.ecoPoints);
    setWalletNotice('');
  }

  async function handleCustomSubmit(e) {
    e.preventDefault();
    if (!customTitle.trim() || !customDesc.trim()) {
      setCustomError('Заполните название и описание покупки');
      return;
    }
    setCustomError('');
    try {
      const preview = await previewListing({
        title: customTitle.trim(),
        description: customDesc.trim(),
        priceKgs: Math.max(0, Number(customPrice) || 0),
        district: customDistrict,
      });
      setSelectedListing(preview);
      setShowCustomForm(false);
    } catch (err) {
      setCustomError(err.message || 'Ошибка создания карточки');
    }
  }

  function handleGoToSeeds() {
    if (!currentListingCredited && ecoResult) {
      handleCreditCurrentPurchase();
    }
    if (selectedListing?.district) {
      const matched = districts.find((d) =>
        d.name.toLowerCase().includes(selectedListing.district.toLowerCase()),
      );
      if (matched) setSelectedDistrict(matched.name);
    }
    seedsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function handleClaimSeeds(plant) {
    if (greenPointsTotal < SEED_COST_POINTS) {
      setWalletNotice(
        `Недостаточно зелёных баллов (${greenPointsTotal} из ${SEED_COST_POINTS}). Нажмите «Зачислить баллы» в Шаге 2 или выберите покупку в ленте.`,
      );
      return;
    }
    setWalletNotice('');
    setGreenPointsTotal((prev) => Math.max(0, prev - SEED_COST_POINTS));

    const nursery = findMatchingNursery(mapData.nurseries, selectedDistrict, plant.name);
    const code = `H2B-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${plant.id}`;
    setCoupon({
      code,
      plantName: plant.name,
      sponsorName: plant.sponsorName,
      district: selectedDistrict,
      nursery,
      pointsUsed: SEED_COST_POINTS,
    });

    setTimeout(() => {
      couponRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  }

  function handleShowNurseryOnMap(nursery) {
    if (nursery) {
      setFocusedNurseryRequest({ id: nursery.id, nonce: Date.now() });
    }
    mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function handleAddPlanting(payload) {
    const saved = await createPlanting(payload);
    saveLocalPlanting(saved);
    setMapData((prev) => ({
      ...prev,
      plantings: mergePlantings([saved], prev.plantings),
    }));
    setGreenPointsTotal((prev) => prev + 50);
  }

  function scrollRibbon(direction) {
    ribbonRef.current?.scrollBy({ left: direction * 300, behavior: 'smooth' });
  }

  const integrationSnippet = `// Встраивание H2B Eco-Widget (Бирге+ / Азия / Elite House / Маркетплейс)
const res = await fetch('https://help2bishkek-backend.vercel.app/api/eco/analyze', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    title: order.title,
    description: order.itemsSummary,
    priceKgs: order.totalKgs
  })
});
const { impactClass, co2Kg, ecoPoints, explanation } = await res.json();`;

  function handleCopySnippet() {
    navigator.clipboard?.writeText(integrationSnippet);
    setCopiedSnippet(true);
    setTimeout(() => setCopiedSnippet(false), 1800);
  }

  const impactStyle = IMPACT_STYLES[ecoResult?.impactClass] || IMPACT_STYLES.NEUTRAL;
  const ImpactIcon = impactStyle.icon;

  return (
    <div className="min-h-screen bg-[#F5F7F6] text-slate-900">
      {/* Sticky H2B Universal Eco-Widget Header */}
      <header className="sticky top-0 z-50 border-b border-emerald-100 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#16A34A] text-white shadow-sm">
              <Leaf className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-lg font-extrabold tracking-tight text-slate-900">
                  H2B <span className="text-[#16A34A]">· Universal Eco-Widget</span>
                </span>
                <span className="hidden rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 sm:inline-block">
                  API для Бирге+ / Азия · Green Nexus / Elite House · Маркетплейсы
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Универсальный эко-виджет: ML-оценка покупки → бесплатные саженцы и безопасные зоны посадки в Бишкеке
              </p>
            </div>
          </div>

          <nav className="hidden items-center gap-1.5 text-xs font-semibold text-slate-600 lg:flex">
            <a href="#step-1" className="rounded-full px-3 py-1.5 hover:bg-emerald-50 hover:text-emerald-700">
              1. Покупка
            </a>
            <a href="#step-2" className="rounded-full px-3 py-1.5 hover:bg-emerald-50 hover:text-emerald-700">
              2. Эко-паспорт ML
            </a>
            <a href="#step-3" className="rounded-full px-3 py-1.5 hover:bg-emerald-50 hover:text-emerald-700">
              3. Подбор семян
            </a>
            <a href="#step-4" className="rounded-full px-3 py-1.5 hover:bg-emerald-50 hover:text-emerald-700">
              4. Карта Бишкека
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowApiModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-emerald-400 hover:text-emerald-700"
            >
              <Code2 className="h-3.5 w-3.5 text-[#16A34A]" />
              <span className="hidden sm:inline">API для партнёров</span>
              <span className="sm:hidden">API</span>
            </button>

            <div className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5">
              <Award className="h-4 w-4 text-emerald-600" />
              <span className="text-xs font-semibold text-emerald-900">
                Кошелёк: <strong className="text-sm font-extrabold">{greenPointsTotal}</strong> б.
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:py-8">
        {apiError && (
          <div className="flex items-center justify-between rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <span>{apiError}</span>
            <button type="button" onClick={() => setApiError('')} className="p-1 text-red-500">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* STEP 1: Partner App Demo Purchase Switcher & Custom Creator */}
        <section id="step-1" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                Шаг 1 · Демо-покупка в партнёрском приложении
              </span>
              <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
                Выберите пример покупки в партнёрском сервисе или введите свой
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <div className="hidden items-center gap-1 sm:flex">
                <button
                  type="button"
                  onClick={() => scrollRibbon(-1)}
                  aria-label="Прокрутить влево"
                  className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-emerald-400 hover:text-emerald-700"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollRibbon(1)}
                  aria-label="Прокрутить вправо"
                  className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-emerald-400 hover:text-emerald-700"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowCustomForm((v) => !v)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-green-700"
              >
                <Plus className="h-4 w-4" />
                {showCustomForm ? 'Скрыть форму' : 'Проверить свою покупку / чек'}
              </button>
            </div>
          </div>

          {showCustomForm && (
            <form
              onSubmit={handleCustomSubmit}
              className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm"
            >
              <h2 className="mb-3 text-sm font-bold text-slate-900">
                Демо-пример покупки в партнёрском приложении
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Название товара или чека *
                  </label>
                  <input
                    type="text"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="Например: Корзина Азия в шоппере или Электрокотёл без угля"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-green-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Сумма (сом KGS) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={customPrice}
                    onChange={(e) => setCustomPrice(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-green-500 focus:outline-none"
                  />
                </div>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Описание для ML-модели *
                  </label>
                  <textarea
                    rows={2}
                    value={customDesc}
                    onChange={(e) => setCustomDesc(e.target.value)}
                    placeholder="Опишите состав покупки, количество (тонны/мешки), материал или отсутствие пластика..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-green-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Район Бишкека
                  </label>
                  <select
                    value={customDistrict}
                    onChange={(e) => setCustomDistrict(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-green-500 focus:outline-none"
                  >
                    {districts.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {customError && <p className="mt-2 text-xs font-semibold text-red-600">{customError}</p>}
              <div className="mt-4 flex justify-end">
                <button
                  type="submit"
                  className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-bold text-white transition hover:bg-slate-800"
                >
                  Показать карточку и рассчитать CO₂
                </button>
              </div>
            </form>
          )}

          {/* Horizontal Ribbon of Demo Purchases */}
          {initialLoading ? (
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800">
                <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
                Подключаемся к облачному ML-контейнеру H2B (ONNX Runtime)...
              </div>
              <div className="flex gap-3 overflow-hidden">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-20 w-64 shrink-0 animate-pulse rounded-2xl border border-slate-200 bg-white p-3"
                  />
                ))}
              </div>
            </div>
          ) : (
            <div ref={ribbonRef} className="h2b-scroll flex gap-3 overflow-x-auto pb-2">
              {listings.map((item) => {
                const active =
                  selectedListing?.id === item.id && selectedListing?.title === item.title;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedListing(item)}
                    className={`flex w-64 shrink-0 items-center gap-3 rounded-2xl border p-3 text-left transition ${
                      active
                        ? 'border-[#16A34A] bg-emerald-50/70 ring-2 ring-[#16A34A]/20'
                        : 'border-slate-200 bg-white hover:border-emerald-300'
                    }`}
                  >
                    <ListingVisual imageKey={item.imageUrl} category={item.category} compact />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-900">{item.title}</p>
                      <p className="text-xs font-extrabold text-[#16A34A]">
                        {formatPrice(item.priceKgs)} сом
                      </p>
                      <p className="truncate text-[11px] text-slate-500">{item.sellerName}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* STEP 2: Partner Purchase Card + Native AI Eco-Passport Widget */}
        {initialLoading ? (
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="h-80 animate-pulse rounded-3xl border border-slate-200 bg-white lg:col-span-5" />
            <div className="h-80 animate-pulse rounded-3xl border border-emerald-100 bg-white lg:col-span-7" />
          </section>
        ) : (
          selectedListing && (
            <section id="step-2" className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Partner Product Card */}
              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
                <ListingVisual imageKey={selectedListing.imageUrl} category={selectedListing.category} />

                <div className="mt-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                        {selectedListing.category}
                      </span>
                      <h2 className="mt-1.5 text-xl font-extrabold text-slate-900">
                        {selectedListing.title}
                      </h2>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-xl font-black text-[#16A34A]">
                        {formatPrice(selectedListing.priceKgs)} сом
                      </div>
                      <div className="text-[11px] text-slate-400">Демо партнёра · Бишкек</div>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-slate-600">{selectedListing.description}</p>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                      <MapPin className="h-3.5 w-3.5 text-[#16A34A]" />
                      {selectedListing.district}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                      <Store className="h-3.5 w-3.5 text-slate-400" />
                      {selectedListing.sellerName}
                    </span>
                  </div>
                </div>
              </div>

              {/* Native AI Eco-Passport Widget */}
              <div className={`flex flex-col justify-between rounded-3xl border p-6 shadow-sm lg:col-span-7 ${impactStyle.panel}`}>
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white shadow-sm">
                        <Cpu className="h-4 w-4 text-[#16A34A]" />
                      </div>
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Шаг 2 · Нативный виджет
                        </span>
                        <h3 className="text-base font-extrabold text-slate-900">
                          H2B Эко-паспорт покупки
                        </h3>
                      </div>
                    </div>

                    {ecoResult && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                        <ShieldCheck className="h-3.5 w-3.5 text-[#16A34A]" />
                        {ecoResult.modelSource === 'ONNX_ML' ? 'ONNX ML (TF-IDF + LogReg/Ridge)' : 'Heuristic'}
                        {' · '}
                        {Math.round((ecoResult.confidence || 0.8) * 100)}%
                      </span>
                    )}
                  </div>

                  {ecoLoading || !ecoResult ? (
                    <div className="mt-8 flex items-center gap-3 text-sm font-medium text-slate-500">
                      <div className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
                      ML-модель оценивает углеродный след покупки...
                    </div>
                  ) : (
                    <div className="mt-5 space-y-5">
                      <div className="flex flex-wrap items-center gap-3">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-extrabold ${impactStyle.badge}`}
                        >
                          <ImpactIcon className="h-4 w-4" />
                          {ecoResult.impactLabelRu}
                        </span>
                        <span className="text-xs font-medium text-slate-500">
                          Класс: <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono">{ecoResult.impactClass}</code>
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="rounded-2xl border border-white bg-white/85 p-4 shadow-xs">
                          <div className="text-xs font-medium text-slate-500">Оценка следа CO₂</div>
                          <div className={`mt-1 text-2xl font-black ${impactStyle.accent}`}>
                            {ecoResult.co2Kg > 0 ? `+${ecoResult.co2Kg}` : ecoResult.co2Kg} кг
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-400">
                            {ecoResult.co2Kg < 0 ? 'предотвращённый выброс' : 'выбросы цикла'}
                          </div>
                        </div>

                        <div className="rounded-2xl border border-white bg-white/85 p-4 shadow-xs">
                          <div className="text-xs font-medium text-slate-500">Зелёные баллы H2B</div>
                          <div className="mt-1 text-2xl font-black text-[#16A34A]">
                            +{ecoResult.ecoPoints}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-400">
                            обмен на семена: {SEED_COST_POINTS} б.
                          </div>
                        </div>

                        <div className="rounded-2xl border border-white bg-white/85 p-4 shadow-xs">
                          <div className="text-xs font-medium text-slate-500">Эквивалент деревьев</div>
                          <div className="mt-1 flex items-center gap-1.5 text-2xl font-black text-slate-800">
                            <Trees className="h-5 w-5 text-emerald-600" />
                            {ecoResult.equivalentTrees}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-400">
                            годовая работа саженцев
                          </div>
                        </div>
                      </div>

                      <p className="rounded-2xl border border-white/80 bg-white/80 p-4 text-sm leading-relaxed text-slate-700">
                        {ecoResult.explanation}
                      </p>
                    </div>
                  )}
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/70 pt-4">
                  {ecoResult && (
                    <button
                      type="button"
                      disabled={currentListingCredited}
                      onClick={handleCreditCurrentPurchase}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                        currentListingCredited
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-emerald-600 bg-white text-emerald-700 hover:bg-emerald-50'
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {currentListingCredited
                        ? `Начислено в кошелёк (+${ecoResult.ecoPoints} б.)`
                        : `Зачислить +${ecoResult.ecoPoints} баллов в кошелёк`}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleGoToSeeds}
                    className="inline-flex items-center gap-2 rounded-2xl bg-[#16A34A] px-5 py-3 text-sm font-extrabold text-white shadow-md shadow-green-600/20 transition hover:bg-green-700"
                  >
                    <Sprout className="h-4 w-4" />
                    Получить бесплатные семена для Бишкека
                  </button>
                </div>
              </div>
            </section>
          )
        )}

        {/* STEP 3: Smart Seed Recommendation by Bishkek District */}
        <section
          id="step-3"
          ref={seedsSectionRef}
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                Шаг 3 · Умный подбор под Бишкек
              </span>
              <h2 className="mt-0.5 text-xl font-extrabold text-slate-900">
                Подберите бесплатные семена и саженцы под ваш район
              </h2>
            </div>

            <div className="w-full sm:w-80">
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Выберите район Бишкека (данные мониторинга MoveGreen)
              </label>
              <select
                value={selectedDistrict}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-800 focus:border-[#16A34A] focus:outline-none"
              >
                {districts.map((d) => (
                  <option key={d.id} value={d.name}>
                    {d.name} (PM2.5: {d.pm25Level} мкг/м³)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {activeDistrictMeta && (
            <div className="mt-4 flex flex-wrap gap-3 rounded-2xl bg-slate-50 p-3.5 text-xs text-slate-700">
              <span className="inline-flex flex-wrap items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 font-semibold shadow-2xs">
                <Wind className="h-3.5 w-3.5 text-orange-500" />
                Зимний индекс PM2.5: <strong>{activeDistrictMeta.pm25Level} мкг/м³</strong>
                <span className="text-[11px] font-medium text-emerald-700">(данные мониторинга MoveGreen)</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 font-semibold shadow-2xs">
                <Sprout className="h-3.5 w-3.5 text-emerald-600" />
                Почва: <strong>{activeDistrictMeta.soilType}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 font-semibold shadow-2xs">
                <Droplets className="h-3.5 w-3.5 text-sky-500" />
                Доступность полива: <strong>{activeDistrictMeta.irrigationAccess}</strong>
              </span>
            </div>
          )}

          {walletNotice && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
              <span>{walletNotice}</span>
              {ecoResult && !currentListingCredited && (
                <button
                  type="button"
                  onClick={handleCreditCurrentPurchase}
                  className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700"
                >
                  Зачислить +{ecoResult.ecoPoints} б. сейчас
                </button>
              )}
            </div>
          )}

          {plantsLoading ? (
            <div className="py-10 text-center text-sm text-slate-500">
              Рассчитываем совместимость растений для {selectedDistrict}...
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
              {recommendations.map((plant, idx) => (
                <div
                  key={plant.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-emerald-400 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                        Топ #{idx + 1} для района
                      </span>
                      <span className="text-lg font-black text-[#16A34A]">{plant.matchScore}%</span>
                    </div>

                    <h3 className="mt-2.5 text-base font-extrabold text-slate-900">{plant.name}</h3>

                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-green-600 transition-all duration-500"
                        style={{ width: `${plant.matchScore}%` }}
                      />
                    </div>

                    <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200/80">
                      <Sparkles className="h-3 w-3 text-amber-600" />
                      {plant.sponsorBadge}
                    </div>

                    <p className="mt-3 text-xs leading-relaxed text-slate-600">
                      {plant.description}
                    </p>
                    <p className="mt-2 rounded-xl bg-emerald-50/60 p-2.5 text-[11px] leading-relaxed text-emerald-900">
                      {plant.reason}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleClaimSeeds(plant)}
                    className="mt-4 w-full rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#16A34A]"
                  >
                    Забрать набор семян ({SEED_COST_POINTS} баллов)
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Virtual Coupon + Nursery Pickup */}
          {coupon && (
            <div
              ref={couponRef}
              className="mt-6 flex flex-col items-start justify-between gap-5 rounded-2xl border-2 border-dashed border-emerald-400 bg-emerald-50/70 p-5 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl border border-emerald-200 bg-white p-2 text-emerald-700 shadow-xs">
                  <QrCode className="h-12 w-12" />
                  <span className="mt-0.5 font-mono text-[9px] font-bold">{coupon.code}</span>
                </div>
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Купон на бесплатные семена сформирован! (списано {coupon.pointsUsed} б.)
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {coupon.plantName} — <span className="text-[#16A34A]">бесплатно</span>
                  </h3>
                  <p className="text-xs text-slate-600">
                    Спонсор: <strong>{coupon.sponsorName}</strong> · Район: <strong>{coupon.district}</strong>
                  </p>
                  {coupon.nursery && (
                    <p className="text-xs text-slate-700">
                      Пункт выдачи (есть в наличии): <strong>{coupon.nursery.name}</strong> ({coupon.nursery.address},{' '}
                      {coupon.nursery.workingHours})
                    </p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {coupon.nursery && (
                  <button
                    type="button"
                    onClick={() => handleShowNurseryOnMap(coupon.nursery)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-green-700"
                  >
                    <MapPin className="h-4 w-4" />
                    Показать питомник на карте
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {/* STEP 4: Interactive Bishkek Map */}
        <section
          id="step-4"
          ref={mapSectionRef}
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                Шаг 4 · Эко-карта Бишкека (OpenStreetMap + слой 2ГИС · MoveGreen)
              </span>
              <h2 className="mt-0.5 text-xl font-extrabold text-slate-900">
                Питомники, разрешённые зоны посадки, мониторинг смога и посадки горожан
              </h2>
            </div>
          </div>

          <BishkekMap
            mapData={mapData}
            districts={districts}
            selectedDistrict={selectedDistrict}
            claimedPlantName={coupon?.plantName}
            focusedNurseryRequest={focusedNurseryRequest}
            onAddPlanting={handleAddPlanting}
          />
        </section>
      </main>

      {/* B2B API Integration Modal */}
      {showApiModal && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                  B2B · Universal Eco-Widget API
                </span>
                <h3 className="mt-1.5 text-lg font-extrabold text-slate-900">
                  Подключение за 5 минут для партнёров Бишкека
                </h3>
                <p className="text-xs text-slate-500">
                  Готовый REST API для программ лояльности (Бирге+ / Азия), девелоперов (Green Nexus / Elite House) и маркетплейсов.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowApiModal(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 text-slate-100">
              <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2 text-[11px] text-slate-400">
                <span>POST /api/eco/analyze · ONNX Runtime (TF-IDF + LogReg / Ridge)</span>
                <button
                  type="button"
                  onClick={handleCopySnippet}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-slate-700"
                >
                  <Copy className="h-3 w-3" />
                  {copiedSnippet ? 'Скопировано!' : 'Копировать'}
                </button>
              </div>
              <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-emerald-300">
                {integrationSnippet}
              </pre>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
              <span>Также доступны: GET /api/plants/recommend?district=..., GET /api/map/data</span>
              <button
                type="button"
                onClick={() => setShowApiModal(false)}
                className="rounded-xl bg-[#16A34A] px-4 py-2 font-bold text-white hover:bg-green-700"
              >
                Закрыть
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
        H2B · Universal Eco-Widget · Данные PM2.5: MoveGreen · Согласованные зоны посадки &amp; 2ГИС
      </footer>
    </div>
  );
}
