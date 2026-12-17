const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/$/, '');

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    let message = `Ошибка сервера (${response.status})`;
    try {
      const data = await response.json();
      if (data?.message) message = data.message;
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(message);
  }

  return response.json();
}

export function getListings() {
  return request('/api/listings');
}

export function previewListing(payload) {
  return request('/api/listings/preview', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function analyzeEco(payload) {
  return request('/api/eco/analyze', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function getDistricts() {
  return request('/api/plants/districts');
}

export function recommendPlants(district) {
  return request(`/api/plants/recommend?district=${encodeURIComponent(district)}`);
}

export function getMapData() {
  return request('/api/map/data');
}

export function createPlanting(payload) {
  return request('/api/map/plantings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
