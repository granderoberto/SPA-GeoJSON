import { API_BASE_URL } from './config';

class ApiError extends Error {
  constructor(message, { status, statusText, url, details } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.statusText = statusText;
    this.url = url;
    this.details = details;
  }
}

const buildUrl = (path, queryParams) => {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${API_BASE_URL}${cleanPath}`, window.location.origin);

  if (queryParams && typeof queryParams === 'object') {
    Object.entries(queryParams).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') {
        return;
      }
      url.searchParams.set(key, String(value));
    });
  }

  return `${url.pathname}${url.search}`;
};

const readBody = async (response) => {
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return response.json();
  }

  const text = await response.text();
  return text ? { message: text } : null;
};

const toErrorMessage = (payload, fallback) => {
  if (!payload) return fallback;
  if (typeof payload === 'string') return payload;
  if (typeof payload.message === 'string') return payload.message;
  if (typeof payload.error === 'string') return payload.error;
  return fallback;
};

const request = async (path, options = {}) => {
  const { query, headers, ...rest } = options;
  const url = buildUrl(path, query);

  let response;
  try {
    response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        ...headers,
      },
      ...rest,
    });
  } catch (error) {
    throw new ApiError('Impossibile contattare il backend.', {
      url,
      details: error?.message,
    });
  }

  const payload = await readBody(response);

  if (!response.ok) {
    const fallback = `Errore API (${response.status} ${response.statusText})`;
    throw new ApiError(toErrorMessage(payload, fallback), {
      status: response.status,
      statusText: response.statusText,
      url,
      details: payload,
    });
  }

  return payload;
};

const get = (path, query) => request(path, { method: 'GET', query });

export { ApiError, request, get };