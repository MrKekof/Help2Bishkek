import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Layers, MapPin, PlusCircle, ShieldCheck, Sprout, Trees, Wind, X } from 'lucide-react';

const BISHKEK_CENTER = [42.8746, 74.5698];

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

const PLANT_OPTIONS = [
  'Карагач (Вяз мелколистный)',
  'Можжевельник казацкий',
  'Клён ясенелистный',
  'Ясень зелёный',
  'Тополь пирамидальный без пуха',
  'Газонная смесь «Бишкек-Зелень»',
  'Сирень персидская',
];

function createNurseryIcon(highlighted) {
  return L.divIcon({
    className: '',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -18],
    html: `
      <div class="${highlighted ? 'nursery-highlight' : ''}" style="
        width:34px;height:34px;border-radius:9999px;
        background:${highlighted ? '#15803d' : '#16a34a'};
        border:3px solid #ffffff;
        box-shadow:0 4px 10px rgba(0,0,0,0.28);
        display:flex;align-items:center;justify-content:center;color:white;
      ">
        <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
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
        background:#0d9488;
        border:2.5px solid #ffffff;
        box-shadow:0 3px 8px rgba(0,0,0,0.25);
        display:flex;align-items:center;justify-content:center;color:white;
      ">
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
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
        background:#059669;border:3px solid #fff;
        box-shadow:0 4px 12px rgba(5,150,105,0.45);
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
        background:linear-gradient(135deg,#10b981,#059669);
        border:3px solid #ffffff;
        box-shadow:0 4px 12px rgba(16,185,129,0.45);
        display:flex;align-items:center;justify-content:center;color:white;
      ">
        <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          <path d="m9 12 2 2 4-4"/>
        </svg>
      </div>`,
  });
}

export function BishkekMap({
  mapData,
  districts,
  selectedDistrict,
  claimedPlantName,
  focusedNurseryId,
  onAddPlanting,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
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

  const [draftCoords, setDraftCoords] = useState(null);
  const [formPlant, setFormPlant] = useState(claimedPlantName || PLANT_OPTIONS[0]);
  const [formDistrict, setFormDistrict] = useState(selectedDistrict || 'Первомайский');
  const [formAuthor, setFormAuthor] = useState('');
  const [formComment, setFormComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    if (claimedPlantName) {
      setFormPlant(claimedPlantName);
    }
  }, [claimedPlantName]);

  useEffect(() => {
    if (selectedDistrict) {
      setFormDistrict(selectedDistrict);
    }
  }, [selectedDistrict]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: BISHKEK_CENTER,
      zoom: 12,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    layersRef.current.smog.addTo(map);
    layersRef.current.approved.addTo(map);
    layersRef.current.nurseries.addTo(map);
    layersRef.current.plantings.addTo(map);
    layersRef.current.draft.addTo(map);

    map.on('click', (e) => {
      setDraftCoords({ lat: e.latlng.lat, lng: e.latlng.lng });
      setSubmitError('');
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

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
        const color = isCritical ? '#dc2626' : '#ea580c';
        const circle = L.circle([zone.lat, zone.lng], {
          radius: zone.radiusMeters,
          color,
          weight: 1.5,
          fillColor: color,
          fillOpacity: isCritical ? 0.24 : 0.17,
        });
        circle.bindPopup(`
          <div style="min-width:225px">
            <div style="font-weight:700;color:#991b1b;margin-bottom:4px">⚠ ${zone.name}</div>
            <div style="font-size:12px;margin-bottom:4px">
              <strong>PM2.5:</strong> ${zone.pm25Level} мкг/м³
              <span style="color:#047857;font-weight:600">(данные мониторинга MoveGreen)</span>
              · <span>${zone.status}</span>
            </div>
            <div style="font-size:12px;color:#475569">${zone.description}</div>
          </div>
        `);
        circle.addTo(smog);
      });
    }

    if (showApproved) {
      APPROVED_PLANTING_ZONES.forEach((z) => {
        const safePopupHtml = `
          <div style="min-width:245px">
            <div style="font-weight:700;color:#047857;margin-bottom:4px">✅ ${z.name}</div>
            <div style="display:inline-block;background:#d1fae5;color:#065f46;padding:2px 8px;border-radius:9999px;font-size:11px;font-weight:700;margin-bottom:6px">
              Официально разрешено мэрией · Слой 2ГИС
            </div>
            <div style="font-size:11px;color:#334155;margin-bottom:6px">${z.status}</div>
            <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:7px 9px;font-size:12px;color:#14532d;margin-bottom:6px">
              <strong>🌱 Как посадить:</strong> ${z.howToPlant}
            </div>
            <a href="${z.twoGisUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;font-size:11px;font-weight:700;color:#059669;text-decoration:underline">
              Открыть безопасную зону в 2ГИС ↗
            </a>
          </div>
        `;

        const safeCircle = L.circle([z.lat, z.lng], {
          radius: z.radiusMeters,
          color: '#16a34a',
          weight: 2,
          dashArray: '6 4',
          fillColor: '#22c55e',
          fillOpacity: 0.14,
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
      mapData.nurseries.forEach((n) => {
        const isHighlighted = focusedNurseryId != null && n.id === focusedNurseryId;
        const marker = L.marker([n.lat, n.lng], {
          icon: createNurseryIcon(isHighlighted),
        });
        marker.bindPopup(`
          <div style="min-width:225px">
            <div style="font-weight:700;color:#15803d;margin-bottom:4px">🌱 ${n.name}</div>
            <div style="font-size:12px;margin-bottom:2px"><strong>Адрес:</strong> ${n.address} (${n.district})</div>
            <div style="font-size:12px;margin-bottom:2px"><strong>График:</strong> ${n.workingHours}</div>
            <div style="font-size:12px;margin-bottom:4px"><strong>Семена:</strong> ${n.availableSeeds}</div>
            <div style="display:inline-block;background:#dcfce7;color:#166534;padding:2px 8px;border-radius:9999px;font-size:11px;font-weight:600">
              Партнёр: ${n.sponsorName}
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
          <div style="min-width:200px">
            <div style="font-weight:700;color:#0f766e;margin-bottom:4px">🌳 ${p.plantName}</div>
            <div style="font-size:12px;margin-bottom:2px"><strong>Кто посадил:</strong> ${p.authorName}</div>
            <div style="font-size:12px;margin-bottom:2px"><strong>Район:</strong> ${p.district}</div>
            <div style="font-size:12px;color:#475569">${p.comment || ''}</div>
          </div>
        `);
        marker.addTo(plantings);
      });
    }
  }, [mapData, showNurseries, showApproved, showSmog, showPlantings, focusedNurseryId]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusedNurseryId) return;
    const marker = nurseryMarkersRef.current.get(focusedNurseryId);
    if (marker) {
      map.flyTo(marker.getLatLng(), 13.5, { duration: 0.7 });
      marker.openPopup();
    }
  }, [focusedNurseryId]);

  useEffect(() => {
    const draftLayer = layersRef.current.draft;
    draftLayer.clearLayers();
    if (draftCoords) {
      L.marker([draftCoords.lat, draftCoords.lng], { icon: createDraftPinIcon() }).addTo(draftLayer);
    }
  }, [draftCoords]);

  async function handleSubmitPlanting(e) {
    e.preventDefault();
    if (!draftCoords) return;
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
        comment: formComment.trim() || 'Посажено через H2B карту Бишкека',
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
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Layers className="h-3.5 w-3.5" /> Слои карты:
          </span>
          <button
            type="button"
            onClick={() => setShowNurseries((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
              showNurseries
                ? 'border-green-600 bg-green-50 text-green-800'
                : 'border-slate-200 bg-white text-slate-500'
            }`}
          >
            <Sprout className="h-3.5 w-3.5 text-green-600" />
            Питомники ({mapData?.nurseries?.length || 0})
          </button>
          <button
            type="button"
            onClick={() => setShowApproved((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
              showApproved
                ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-white text-slate-500'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Разрешённые зоны посадки (согласование с мэрией / слой 2ГИС) ({APPROVED_PLANTING_ZONES.length})
          </button>
          <button
            type="button"
            onClick={() => setShowSmog((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
              showSmog
                ? 'border-red-500 bg-red-50 text-red-700'
                : 'border-slate-200 bg-white text-slate-500'
            }`}
          >
            <Wind className="h-3.5 w-3.5 text-red-500" />
            Зоны смога PM2.5 · MoveGreen ({mapData?.smogZones?.length || 0})
          </button>
          <button
            type="button"
            onClick={() => setShowPlantings((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
              showPlantings
                ? 'border-teal-600 bg-teal-50 text-teal-800'
                : 'border-slate-200 bg-white text-slate-500'
            }`}
          >
            <Trees className="h-3.5 w-3.5 text-teal-600" />
            Посадки горожан ({mapData?.plantings?.length || 0})
          </button>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
          <MapPin className="h-3.5 w-3.5 text-emerald-600" />
          Кликните по карте, чтобы отметить свою посадку
        </div>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
        <div ref={containerRef} className="h-[460px] w-full bg-slate-100" />

        {draftCoords && (
          <div className="absolute bottom-3 left-3 right-3 z-[400] mx-auto max-w-md rounded-2xl border border-emerald-200 bg-white/95 p-4 shadow-xl backdrop-blur-md sm:left-auto sm:right-3">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <PlusCircle className="h-4 w-4 text-green-600" />
                Отметить мою посадку здесь
              </div>
              <button
                type="button"
                onClick={() => setDraftCoords(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-3 text-xs text-slate-500">
              Координаты: {draftCoords.lat.toFixed(4)}, {draftCoords.lng.toFixed(4)}
            </p>
            <form onSubmit={handleSubmitPlanting} className="space-y-2.5">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">Растение</label>
                  <select
                    value={formPlant}
                    onChange={(e) => setFormPlant(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-green-500 focus:outline-none"
                  >
                    {PLANT_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">Район</label>
                  <select
                    value={formDistrict}
                    onChange={(e) => setFormDistrict(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-green-500 focus:outline-none"
                  >
                    {(districts || []).map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">Ваше имя *</label>
                <input
                  type="text"
                  value={formAuthor}
                  onChange={(e) => setFormAuthor(e.target.value)}
                  placeholder="Например: Айбек"
                  className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs focus:border-green-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">Комментарий</label>
                <input
                  type="text"
                  value={formComment}
                  onChange={(e) => setFormComment(e.target.value)}
                  placeholder="Посадили в разрешённой зоне после покупки в партнёрском сервисе"
                  className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs focus:border-green-500 focus:outline-none"
                />
              </div>
              {submitError && <p className="text-xs font-medium text-red-600">{submitError}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-green-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-green-700 disabled:opacity-60"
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
