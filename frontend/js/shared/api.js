const API_ROOT = window.location.protocol === 'file:'
  ? 'http://localhost:3000/api'
  : `${window.location.origin}/api`;

const JSON_HEADERS = {
  'Content-Type': 'application/json'
};

export function apiUrl(path) {
  return `${API_ROOT}${path}`;
}

export async function fetchJson(path, options = {}) {
  const response = await fetch(apiUrl(path), {
    ...options,
    headers: {
      ...JSON_HEADERS,
      ...(options.headers || {})
    }
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed with status ${response.status}`);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export function formatMoney(cents) {
  return `$${(cents / 100).toFixed(2)}`;
}

export function formatDate(value, options = {}) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    ...options
  }).format(new Date(Number(value)));
}

export function formatOrderDate(value) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  }).format(new Date(Number(value)));
}

export function ratingImagePath(stars) {
  return `images/ratings/rating-${Math.round(Number(stars) * 10)}.png`;
}

export function productImagePath(image) {
  return image.startsWith('/') ? image.slice(1) : image;
}