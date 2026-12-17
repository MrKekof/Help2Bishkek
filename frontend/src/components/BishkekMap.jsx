import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  AlertCircle,
  CheckCircle2,
  Layers,
  MapPin,
  Moon,
  PlusCircle,
  ShieldCheck,
  Sprout,
  Sun,
  Trees,
  Wind,
  X,
} from 'lucide-react';

const BISHKEK_CENTER = [42.8746, 74.5698];

const DARK_TILES_URL = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
const LIGHT_TILES_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const BISHKEK_BOUNDS = { minLat: 42.72, maxLat: 43.02, minLng: 74.38, maxLng: 74.78 };

function isWithinBishkek(lat, lng) {
  return (
    lat >= BISHKEK_BOUNDS.minLat &&
    lat <= BISHKEK_BOUNDS.maxLat &&
    lng >= BISHKEK_BOUNDS.minLng &&
    lng <= BISHKEK_BOUNDS.maxLng
  );
}

const PLANT_OPTIONS = [
  'Карагач (Вяз мелколистный)',
  'Можжевельник казацкий',
  'Клён ясенелистный',
  'Ясень зелёный',
  'Тополь пирамидальный без пуха',
  'Газонная смесь «Бишкек-Зелень»',
  'Сирень персидская',
];

const DISTRICT_CENTERS = [
  { name: 'Октябрьский', lat: 42.835, lng: 74.612 },
  { name: 'Ленинский', lat: 42.872, lng: 74.552 },
  { name: 'Свердловский', lat: 42.898, lng: 74.618 },
  { name: 'Первомайский', lat: 42.879, lng: 74.594 },
  { name: 'ж/м Арча-Бешик', lat: 42.823, lng: 74.536 },
  { name: 'ж/м Ак-Орго', lat: 42.852, lng: 74.518 },
  { name: 'мкр. Джал', lat: 42.843, lng: 74.569 },
  { name: 'ж/м Кок-Жар', lat: 42.842, lng: 74.636 },
];

const APPROVED_PLANTING_ZONES = [
  {
    id: 'ap-1',
    name: 'Парк «Ынтымак-2» — южный зелёный пояс',
    district: 'Октябрьский',
    lat: 42.8278,
    lng: 74.6025,
    radiusMeters: 300,
    status: 'Согласовано с мэрией и МП «Бишкекзеленхоз» · Вне подземных сетей',
    howToPlant:
      'Выкопайте лунку 50×50 см на отступе 3 м от велодорожки, добавьте 5 см дренажа, полейте 15 л воды из арычной линии и замульчируйте приствольный круг.',
    twoGisUrl: 'https://2gis.kg/bishkek?m=74.6025%2C42.8278%2F16',
  },
  {
    id: 'ap-2',
    name: 'Бульвар Молодой Гвардии (официальный зелёный коридор)',
    district: 'Ленинский',
    lat: 42.8785,
    lng: 74.5732,
    radiusMeters: 260,
    status: 'Муниципальная зона озеленения · Без коммуникаций и риска штрафов',
    howToPlant:
      'Посадка в открытые грунтовые квадраты между вязами (шаг 4 м), глубина 45 см, обязательна подвязка саженца к колышку.',
    twoGisUrl: 'https://2gis.kg/bishkek?m=74.5732%2C42.8785%2F16',
  },
  {
    id: 'ap-3',
    name: 'Эко-буфер ул. Ахунбаева / ж/м Кок-Жар',
    district: 'ж/м Кок-Жар',
    lat: 42.8420,
    lng: 74.6315,
    radiusMeters: 280,
    status: 'Одобрено мэрией г. Бишкек · Свободно от газопровода и кабелей',
    howToPlant:
      'Смешайте местный суглинок с плодородным грунтом 1:1, сформируйте земляной валик вокруг ствола для удержания влаги.',
    twoGisUrl: 'https://2gis.kg/bishkek?m=74.6315%2C42.8420%2F16',
  },
  {
    id: 'ap-4',
    name: 'Школьная аллея ж/м Арча-Бешик (ул. Чортекова)',
    district: 'ж/м Арча-Бешик',
    lat: 42.8295,
    lng: 74.5455,
    radiusMeters: 300,
    status: 'Согласовано с МТУ мэрии · Безопасный отступ 2.5 м от водопровода',
    howToPlant:
      'Высаживайте карагач или можжевельник с целым земляным комом, поливайте 2 раза в неделю в первый месяц укоренения.',
    twoGisUrl: 'https://2gis.kg/bishkek?m=74.5455%2C42.8295%2F16',
  },
];

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function distanceMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function findNearestDistrictName(lat, lng, fallback) {
  let best = fallback;
  let bestDist = Infinity;
  for (const d of DISTRICT_CENTERS) {
    const dist = distanceMeters(lat, lng, d.lat, d.lng);
    if (dist < bestDist) {
      bestDist = dist;
      best = d.name;
    }
  }
  return best;
}

function createNurseryIcon(highlighted) {
  return L.divIcon({
    className: '',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -18],
    html: `
      <div class="${highlighted ? 'nursery-highlight' : ''}" style="
        width:34px;height:34px;border-radius:9999px;
        background:${highlighted ? '#34d399' : '#10b981'};
        border:2.5px solid #ffffff;
        box-shadow:0 4px 12px rgba(0,0,0,0.35);
        display:flex;align-items:center;justify-content:center;color:#042417;
      ">
        <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
          <path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-10"/>
          <path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/>
          <path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/>
        </svg>
      </div>`,
  });
}

function createPlantingIcon() {
  return L.divIcon({
    className: '',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
    html: `
      <div style="
        width:28px;height:28px;border-radius:9999px;
        background:#14b8a6;
        border:2.5px solid #ffffff;
        box-shadow:0 3px 10px rgba(0,0,0,0.32);
        display:flex;align-items:center;justify-content:center;color:#042420;
      ">
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 19v-7"/><path d="M5 12h14l-7-9z"/>
        </svg>
      </div>`,
  });
}

function createDraftPinIcon() {
  return L.divIcon({
    className: '',
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    html: `
      <div style="
        width:32px;height:32px;border-radius:9999px 9999px 9999px 0;
        transform:rotate(-45deg);
        background:#10b981;border:2.5px solid #ffffff;
        box-shadow:0 6px 14px rgba(16,185,129,0.45);
      "></div>`,
  });
}

function createApprovedZoneIcon() {
  return L.divIcon({
    className: '',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -18],
    html: `
      <div style="
        width:34px;height:34px;border-radius:9999px;
        background:linear-gradient(135deg,#34d399,#10b981);
        border:2.5px solid #ffffff;
        box-shadow:0 5px 14px rgba(16,185,129,0.4);
        display:flex;align-items:center;justify-content:center;color:#042417;
      ">
        <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          <path d="m9 12 2 2 4-4"/>
        </svg>
      </div>`,
  });
}

export function BishkekMap({
  isDark = true,
  mapData,
  districts,
  selectedDistrict,
  claimedPlantName,
  focusedNurseryRequest,
  onAddPlanting,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayerRef = useRef(null);
  const layersRef = useRef({
    nurseries: L.layerGroup(),
    approved: L.layerGroup(),
    smog: L.layerGroup(),
    plantings: L.layerGroup(),
    draft: L.layerGroup(),
  });
  const nurseryMarkersRef = useRef(new Map());

  const [showNurseries, setShowNurseries] = useState(true);
  const [showApproved, setShowApproved] = useState(true);
  const [showSmog, setShowSmog] = useState(true);
  const [showPlantings, setShowPlantings] = useState(true);
  const [darkTiles, setDarkTiles] = useState(isDark);
  const [wheelActive, setWheelActive] = useState(false);

  const [draftCoords, setDraftCoords] = useState(null);
  const [formPlant, setFormPlant] = useState(claimedPlantName || PLANT_OPTIONS[0]);
  const [formDistrict, setFormDistrict] = useState(selectedDistrict || 'Первомайский');
  const [formAuthor, setFormAuthor] = useState('');
  const [formComment, setFormComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    setDarkTiles(isDark);
  }, [isDark]);

  useEffect(() => {
    if (claimedPlantName) {
      setFormPlant(claimedPlantName);
    }
  }, [claimedPlantName]);

  useEffect(() => {
    if (selectedDistrict && !draftCoords) {
      setFormDistrict(selectedDistrict);
    }
  }, [selectedDistrict, draftCoords]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: BISHKEK_CENTER,
      zoom: 12,
      minZoom: 11,
      maxBounds: [
        [42.68, 74.32],
        [43.06, 74.84],
      ],
      maxBoundsViscosity: 0.85,
      scrollWheelZoom: false,
    });

    tileLayerRef.current = L.tileLayer(isDark ? DARK_TILES_URL : LIGHT_TILES_URL, {
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map);

    layersRef.current.smog.addTo(map);
    layersRef.current.approved.addTo(map);
    layersRef.current.nurseries.addTo(map);
    layersRef.current.plantings.addTo(map);
    layersRef.current.draft.addTo(map);

    map.on('click', (e) => {
      map.scrollWheelZoom.enable();
      setWheelActive(true);
      setDraftCoords({ lat: e.latlng.lat, lng: e.latlng.lng });
      setFormDistrict((prev) => findNearestDistrictName(e.latlng.lat, e.latlng.lng, prev));
      setSubmitError('');
    });

    map.on('popupopen', (e) => {
      map.scrollWheelZoom.enable();
      setWheelActive(true);
      const popupEl = e.popup.getElement();
      if (!popupEl) return;
      const btn = popupEl.querySelector('[data-approve-zone]');
      if (btn) {
        btn.onclick = () => {
          const zoneId = btn.getAttribute('data-approve-zone');
          const zone = APPROVED_PLANTING_ZONES.find((z) => z.id === zoneId);
          if (!zone) return;
          map.closePopup();
          setDraftCoords({ lat: zone.lat, lng: zone.lng });
          setFormDistrict(zone.district);
          setSubmitError('');
        };
      }
    });

    const el = containerRef.current;
    const handleMouseLeave = () => {
      map.scrollWheelZoom.disable();
      setWheelActive(false);
    };
    el.addEventListener('mouseleave', handleMouseLeave);

    mapRef.current = map;

    return () => {
      el.removeEventListener('mouseleave', handleMouseLeave);
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!tileLayerRef.current) return;
    tileLayerRef.current.setUrl(darkTiles ? DARK_TILES_URL : LIGHT_TILES_URL);
  }, [darkTiles]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const { nurseries, approved, smog, plantings } = layersRef.current;
    nurseries.clearLayers();
    approved.clearLayers();
    smog.clearLayers();
    plantings.clearLayers();
    nurseryMarkersRef.current.clear();

    if (showSmog && mapData?.smogZones) {
      mapData.smogZones.forEach((zone) => {
        const isCritical = zone.pm25Level >= 160;
        const color = isCritical ? '#fb7185' : '#fb923c';
        const circle = L.circle([zone.lat, zone.lng], {
          radius: zone.radiusMeters,
          color,
          weight: 1.6,
          fillColor: color,
          fillOpacity: isCritical ? 0.22 : 0.16,
          bubblingMouseEvents: false,
        });
        circle.bindPopup(`
          <div style="min-width:230px">
            <div style="font-weight:700;color:var(--h2b-accent-danger);margin-bottom:4px">⚠ ${escapeHtml(zone.name)}</div>
            <div style="font-size:12px;color:var(--h2b-text);margin-bottom:4px">
              <strong>PM2.5:</strong> ${escapeHtml(zone.pm25Level)} мкг/м³
              <span style="color:var(--h2b-accent-green);font-weight:600">(данные мониторинга MoveGreen)</span>
              · <span>${escapeHtml(zone.status)}</span>
            </div>
            <div style="font-size:12px;color:var(--h2b-muted)">${escapeHtml(zone.description)}</div>
          </div>
        `);
        circle.addTo(smog);
      });
    }

    if (showApproved) {
      APPROVED_PLANTING_ZONES.forEach((z) => {
        const safePopupHtml = `
          <div style="min-width:255px">
            <div style="font-weight:700;color:var(--h2b-accent-green);margin-bottom:5px">✅ ${escapeHtml(z.name)}</div>
            <div style="display:inline-block;background:var(--h2b-pill-bg);color:var(--h2b-pill-text);border:1px solid var(--h2b-pill-border);padding:2px 8px;border-radius:9999px;font-size:11px;font-weight:700;margin-bottom:6px">
              Официально разрешено мэрией · Слой 2ГИС
            </div>
            <div style="font-size:11px;color:var(--h2b-muted);margin-bottom:7px">${escapeHtml(z.status)}</div>
            <div style="background:var(--h2b-callout-bg);border:1px solid var(--h2b-callout-border);border-radius:10px;padding:8px 10px;font-size:12px;color:var(--h2b-callout-text);margin-bottom:9px">
              <strong>🌱 Как посадить:</strong> ${escapeHtml(z.howToPlant)}
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
              <button type="button" data-approve-zone="${escapeHtml(z.id)}" style="
                background:#10b981;color:#042417;border:none;border-radius:8px;
                padding:6px 11px;font-size:11px;font-weight:800;cursor:pointer;
              ">
                🌱 Посадить здесь
              </button>
              <a href="${escapeHtml(z.twoGisUrl)}" target="_blank" rel="noopener noreferrer" style="font-size:11px;font-weight:700;color:var(--h2b-accent-green);text-decoration:underline">
                Слой в 2ГИС ↗
              </a>
            </div>
          </div>
        `;

        const safeCircle = L.circle([z.lat, z.lng], {
          radius: z.radiusMeters,
          color: '#10b981',
          weight: 2,
          dashArray: '6 4',
          fillColor: '#10b981',
          fillOpacity: 0.14,
          bubblingMouseEvents: false,
        });
        safeCircle.bindPopup(safePopupHtml);
        safeCircle.addTo(approved);

        const safeMarker = L.marker([z.lat, z.lng], {
          icon: createApprovedZoneIcon(),
        });
        safeMarker.bindPopup(safePopupHtml);
        safeMarker.addTo(approved);
      });
    }

    if (showNurseries && mapData?.nurseries) {
      const highlightedId = focusedNurseryRequest?.id;
      mapData.nurseries.forEach((n) => {
        const isHighlighted = highlightedId != null && n.id === highlightedId;
        const marker = L.marker([n.lat, n.lng], {
          icon: createNurseryIcon(isHighlighted),
        });
        marker.bindPopup(`
          <div style="min-width:225px">
            <div style="font-weight:700;color:var(--h2b-accent-green);margin-bottom:4px">🌱 ${escapeHtml(n.name)}</div>
            <div style="font-size:12px;color:var(--h2b-text);margin-bottom:2px"><strong>Адрес:</strong> ${escapeHtml(n.address)} (${escapeHtml(n.district)})</div>
            <div style="font-size:12px;color:var(--h2b-muted);margin-bottom:2px"><strong>График:</strong> ${escapeHtml(n.workingHours)}</div>
            <div style="font-size:12px;color:var(--h2b-muted);margin-bottom:6px"><strong>Семена:</strong> ${escapeHtml(n.availableSeeds)}</div>
            <div style="display:inline-block;background:var(--h2b-pill-bg);color:var(--h2b-pill-text);border:1px solid var(--h2b-pill-border);padding:2px 8px;border-radius:9999px;font-size:11px;font-weight:600">
              Партнёр: ${escapeHtml(n.sponsorName)}
            </div>
          </div>
        `);
        marker.addTo(nurseries);
        nurseryMarkersRef.current.set(n.id, marker);
      });
    }

    if (showPlantings && mapData?.plantings) {
      mapData.plantings.forEach((p) => {
        const marker = L.marker([p.lat, p.lng], {
          icon: createPlantingIcon(),
        });
        marker.bindPopup(`
          <div style="min-width:205px">
            <div style="font-weight:700;color:var(--h2b-accent-teal);margin-bottom:4px">🌳 ${escapeHtml(p.plantName)}</div>
            <div style="font-size:12px;color:var(--h2b-text);margin-bottom:2px"><strong>Кто посадил:</strong> ${escapeHtml(p.authorName)}</div>
            <div style="font-size:12px;color:var(--h2b-muted);margin-bottom:3px"><strong>Район:</strong> ${escapeHtml(p.district)}</div>
            <div style="font-size:12px;color:var(--h2b-muted)">${escapeHtml(p.comment || '')}</div>
          </div>
        `);
        marker.addTo(plantings);
      });
    }
  }, [mapData, showNurseries, showApproved, showSmog, showPlantings, focusedNurseryRequest]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusedNurseryRequest?.id) return;
    setShowNurseries(true);
    const timer = setTimeout(() => {
      const marker = nurseryMarkersRef.current.get(focusedNurseryRequest.id);
      if (marker) {
        map.flyTo(marker.getLatLng(), 13.5, { duration: 0.7 });
        marker.openPopup();
      }
    }, 60);
    return () => clearTimeout(timer);
  }, [focusedNurseryRequest]);

  useEffect(() => {
    const draftLayer = layersRef.current.draft;
    draftLayer.clearLayers();
    if (draftCoords) {
      L.marker([draftCoords.lat, draftCoords.lng], { icon: createDraftPinIcon() }).addTo(draftLayer);
    }
  }, [draftCoords]);

  const draftZoneCheck = useMemo(() => {
    if (!draftCoords) return null;
    let nearestZone = APPROVED_PLANTING_ZONES[0];
    let minDist = Infinity;
    for (const z of APPROVED_PLANTING_ZONES) {
      const dist = distanceMeters(draftCoords.lat, draftCoords.lng, z.lat, z.lng);
      if (dist < minDist) {
        minDist = dist;
        nearestZone = z;
      }
    }
    const isInsideSafeZone = minDist <= nearestZone.radiusMeters + 120;
    return { isInsideSafeZone, nearestZone, distanceMeters: Math.round(minDist) };
  }, [draftCoords]);

  const isOutOfBounds = draftCoords ? !isWithinBishkek(draftCoords.lat, draftCoords.lng) : false;
  const districtOptions =
    districts && districts.length > 0
      ? districts.map((d) => d.name)
      : DISTRICT_CENTERS.map((d) => d.name);

  function handleSnapToSafeZone() {
    if (!draftZoneCheck?.nearestZone) return;
    const z = draftZoneCheck.nearestZone;
    setDraftCoords({ lat: z.lat, lng: z.lng });
    setFormDistrict(z.district);
    setSubmitError('');
    mapRef.current?.flyTo([z.lat, z.lng], 14, { duration: 0.6 });
  }

  async function handleSubmitPlanting(e) {
    e.preventDefault();
    if (!draftCoords || isOutOfBounds) return;
    if (!formAuthor.trim()) {
      setSubmitError('Укажите ваше имя');
      return;
    }

    setSubmitting(true);
    setSubmitError('');
    try {
      await onAddPlanting({
        lat: Number(draftCoords.lat.toFixed(6)),
        lng: Number(draftCoords.lng.toFixed(6)),
        district: formDistrict,
        plantName: formPlant,
        authorName: formAuthor.trim(),
        comment:
          formComment.trim() ||
          (draftZoneCheck?.isInsideSafeZone
            ? `Посажено в разрешённой зоне (${draftZoneCheck.nearestZone.name})`
            : 'Посажено через H2B карту Бишкека'),
      });
      setDraftCoords(null);
      setFormAuthor('');
      setFormComment('');
    } catch (err) {
      setSubmitError(err.message || 'Не удалось сохранить посадку');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-[#6E837B]">
            <Layers className="h-3.5 w-3.5" /> Слои карты:
          </span>
          <button
            type="button"
            onClick={() => setShowNurseries((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
              showNurseries
                ? 'border-green-600 bg-green-50 text-green-800 dark:border-emerald-500/40 dark:bg-emerald-500/12 dark:text-emerald-300'
                : 'border-slate-200 bg-white text-slate-500 dark:border-[#263630] dark:bg-[#17211E] dark:text-[#6E837B]'
            }`}
          >
            <Sprout className="h-3.5 w-3.5 text-green-600 dark:text-emerald-400" />
            Питомники ({mapData?.nurseries?.length || 0})
          </button>
          <button
            type="button"
            onClick={() => setShowApproved((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
              showApproved
                ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-400/45 dark:bg-emerald-500/15 dark:text-emerald-200'
                : 'border-slate-200 bg-white text-slate-500 dark:border-[#263630] dark:bg-[#17211E] dark:text-[#6E837B]'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            Разрешённые зоны посадки (мэрия / слой 2ГИС) ({APPROVED_PLANTING_ZONES.length})
          </button>
          <button
            type="button"
            onClick={() => setShowSmog((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
              showSmog
                ? 'border-rose-500 bg-rose-50 text-rose-800 dark:border-rose-400/40 dark:bg-rose-500/12 dark:text-rose-300'
                : 'border-slate-200 bg-white text-slate-500 dark:border-[#263630] dark:bg-[#17211E] dark:text-[#6E837B]'
            }`}
          >
            <Wind className="h-3.5 w-3.5 text-rose-500 dark:text-rose-400" />
            Зоны смога PM2.5 · MoveGreen ({mapData?.smogZones?.length || 0})
          </button>
          <button
            type="button"
            onClick={() => setShowPlantings((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
              showPlantings
                ? 'border-teal-600 bg-teal-50 text-teal-800 dark:border-teal-400/40 dark:bg-teal-500/12 dark:text-teal-300'
                : 'border-slate-200 bg-white text-slate-500 dark:border-[#263630] dark:bg-[#17211E] dark:text-[#6E837B]'
            }`}
          >
            <Trees className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
            Посадки горожан ({mapData?.plantings?.length || 0})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDarkTiles((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 transition hover:border-emerald-400 dark:border-[#263630] dark:bg-[#17211E] dark:text-[#A3B5AE] dark:hover:border-emerald-500/40 dark:hover:text-[#E6F0EC]"
          >
            {darkTiles ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-500 dark:text-amber-300" />
                Светлая карта
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                Тёмная карта
              </>
            )}
          </button>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-200">
            <MapPin className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            {wheelActive
              ? 'Зум колёсиком активен'
              : 'Кликните по зелёной зоне или точке на карте'}
          </div>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-slate-200 shadow-sm dark:border-[#22312C] dark:shadow-lg dark:shadow-black/30">
        <div ref={containerRef} className="h-[460px] w-full bg-slate-100 dark:bg-[#0D1311]" />

        {draftCoords && (
          <div className="absolute bottom-3 left-3 right-3 z-[400] mx-auto max-w-md rounded-2xl border border-emerald-200 bg-white/95 p-4 text-slate-900 shadow-xl backdrop-blur-md dark:border-emerald-500/30 dark:bg-[#121A17]/95 dark:text-[#E6F0EC] dark:shadow-2xl dark:shadow-black/70 sm:left-auto sm:right-3">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-[#E6F0EC]">
                <PlusCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Отметить мою посадку здесь
              </div>
              <button
                type="button"
                onClick={() => setDraftCoords(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:text-[#6E837B] dark:hover:bg-[#1A2622] dark:hover:text-[#E6F0EC]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-2 text-xs text-slate-500 dark:text-[#6E837B]">
              Координаты: {draftCoords.lat.toFixed(4)}, {draftCoords.lng.toFixed(4)}
            </p>

            {isOutOfBounds ? (
              <div className="mb-3 space-y-1.5 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-[11px] text-rose-900 dark:border-rose-400/30 dark:bg-rose-500/12 dark:text-rose-200">
                <div className="flex items-start gap-1.5 font-semibold">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-300" />
                  <span>
                    Выбранная точка находится за пределами границ Бишкека. Выберите точку внутри города или перенесите в ближайшую согласованную зону.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleSnapToSafeZone}
                  className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-rose-700 dark:bg-rose-400 dark:font-extrabold dark:text-[#23060C] dark:hover:bg-rose-300"
                >
                  Перенести в ближайшую разрешённую зону
                </button>
              </div>
            ) : (
              draftZoneCheck && (
                <div
                  className={`mb-3 rounded-xl border p-2.5 text-[11px] ${
                    draftZoneCheck.isInsideSafeZone
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-400/25 dark:bg-emerald-500/10 dark:text-emerald-200'
                      : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-400/25 dark:bg-amber-500/10 dark:text-amber-200'
                  }`}
                >
                  {draftZoneCheck.isInsideSafeZone ? (
                    <div className="flex items-start gap-1.5 font-semibold">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>
                        Внутри согласованной зоны мэрии ({draftZoneCheck.nearestZone.name}) — безопасно, без подземных сетей и штрафов.
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="flex items-start gap-1.5 font-semibold">
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-300" />
                        <span>
                          Точка вне муниципальных зон (ближайшая — в {draftZoneCheck.distanceMeters} м). Для города без риска коммуникаций лучше выбрать зону 2ГИС/мэрии.
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleSnapToSafeZone}
                        className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-amber-700 dark:bg-amber-400 dark:font-extrabold dark:text-[#1E1403] dark:hover:bg-amber-300"
                      >
                        Перенести в ближайшую разрешённую зону
                      </button>
                    </div>
                  )}
                </div>
              )
            )}

            <form onSubmit={handleSubmitPlanting} className="space-y-2.5">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-[#A3B5AE]">Растение</label>
                  <select
                    value={formPlant}
                    onChange={(e) => setFormPlant(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-[#273832] dark:bg-[#17211E] dark:text-[#E6F0EC] dark:focus:border-emerald-400"
                  >
                    {PLANT_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-[#A3B5AE]">Район</label>
                  <select
                    value={formDistrict}
                    onChange={(e) => setFormDistrict(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-[#273832] dark:bg-[#17211E] dark:text-[#E6F0EC] dark:focus:border-emerald-400"
                  >
                    {districtOptions.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-[#A3B5AE]">Ваше имя *</label>
                <input
                  type="text"
                  maxLength={60}
                  value={formAuthor}
                  onChange={(e) => setFormAuthor(e.target.value)}
                  placeholder="Например: Айбек"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-[#273832] dark:bg-[#17211E] dark:text-[#E6F0EC] dark:placeholder:text-[#5F746C] dark:focus:border-emerald-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-[#A3B5AE]">Комментарий</label>
                <input
                  type="text"
                  maxLength={280}
                  value={formComment}
                  onChange={(e) => setFormComment(e.target.value)}
                  placeholder="Посадили в разрешённой зоне после покупки в партнёрском сервисе"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-[#273832] dark:bg-[#17211E] dark:text-[#E6F0EC] dark:placeholder:text-[#5F746C] dark:focus:border-emerald-400"
                />
              </div>
              {submitError && <p className="text-xs font-medium text-rose-600 dark:text-rose-300">{submitError}</p>}
              <button
                type="submit"
                disabled={submitting || isOutOfBounds}
                className="w-full rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60 dark:bg-emerald-500 dark:font-extrabold dark:text-[#042417] dark:hover:bg-emerald-400"
              >
                {submitting ? 'Сохраняем на карте...' : 'Добавить посадку на карту Бишкека'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
