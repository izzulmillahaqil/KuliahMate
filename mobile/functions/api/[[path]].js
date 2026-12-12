const API_PREFIX = '/api';
const REQUEST_HEADERS = ['accept', 'authorization', 'content-type', 'cookie', 'origin'];
const HOP_BY_HOP_HEADERS = new Set([
  'connection',
  'proxy-connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'http2-settings',
  'upgrade',
  'content-length',
]);

function jsonError(status, message) {
  return new Response(JSON.stringify({
    success: false,
    error: { message },
  }), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

function getUpstreamOrigin(value) {
  if (typeof value !== 'string' || !value.trim()) return null;

  try {
    const origin = new URL(value);
    if (
      origin.protocol !== 'https:'
      || origin.username
      || origin.password
      || origin.pathname !== '/'
      || origin.search
      || origin.hash
    ) return null;

    return origin.origin;
  } catch {
    return null;
  }
}

function createUpstreamRequest(request, upstreamOrigin) {
  const incomingUrl = new URL(request.url);
  if (incomingUrl.pathname !== API_PREFIX && !incomingUrl.pathname.startsWith(`${API_PREFIX}/`)) {
    return null;
  }

  const upstreamUrl = new URL(`${incomingUrl.pathname}${incomingUrl.search}`, upstreamOrigin);
  const headers = new Headers();
  for (const name of REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }

  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  return new Request(upstreamUrl, {
    method: request.method,
    headers,
    ...(hasBody ? { body: request.body, duplex: 'half' } : {}),
    redirect: 'manual',
    signal: request.signal,
  });
}

function responseHopByHopHeaders(headers) {
  const blocked = new Set(HOP_BY_HOP_HEADERS);
  const connectionHeader = headers.get('connection');
  if (connectionHeader) {
    for (const name of connectionHeader.split(',')) {
      const normalized = name.trim().toLowerCase();
      if (normalized) blocked.add(normalized);
    }
  }
  return blocked;
}

function getSetCookieValues(headers) {
  if (typeof headers.getSetCookie === 'function') return headers.getSetCookie();
  if (typeof headers.getAll === 'function') return headers.getAll('Set-Cookie');

  const value = headers.get('Set-Cookie');
  return value ? [value] : [];
}

function rewriteSameOriginLocation(value, upstreamUrl) {
  try {
    const upstreamOrigin = new URL(upstreamUrl).origin;
    const location = new URL(value, upstreamUrl);
    if (
      location.origin !== upstreamOrigin
      || (location.pathname !== API_PREFIX && !location.pathname.startsWith(`${API_PREFIX}/`))
    ) return null;

    return `${location.pathname}${location.search}${location.hash}`;
  } catch {
    return null;
  }
}

function createProxyResponse(upstream, upstreamUrl) {
  const blockedHeaders = responseHopByHopHeaders(upstream.headers);
  const headers = new Headers();

  for (const [name, value] of upstream.headers) {
    const normalized = name.toLowerCase();
    if (blockedHeaders.has(normalized) || normalized === 'set-cookie' || normalized === 'location') continue;
    headers.append(name, value);
  }

  for (const cookie of getSetCookieValues(upstream.headers)) {
    headers.append('Set-Cookie', cookie);
  }

  const upstreamLocation = upstream.headers.get('location');
  if (upstreamLocation !== null) {
    const safeLocation = rewriteSameOriginLocation(upstreamLocation, upstreamUrl);
    if (!safeLocation) return null;
    headers.set('Location', safeLocation);
  }

  // API responses can contain user-specific data and session cookies.
  headers.set('Cache-Control', 'no-store');
  return new Response(upstream.body, {
    status: upstream.status,
    headers,
  });
}

export async function onRequest({ request, env }) {
  const upstreamOrigin = getUpstreamOrigin(env?.API_ORIGIN);
  if (!upstreamOrigin) {
    return jsonError(500, 'Layanan API belum dikonfigurasi dengan origin HTTPS yang valid.');
  }

  const upstreamRequest = createUpstreamRequest(request, upstreamOrigin);
  if (!upstreamRequest) return jsonError(404, 'Rute API tidak ditemukan.');

  let upstream;
  try {
    upstream = await fetch(upstreamRequest);
  } catch {
    return jsonError(502, 'Layanan API sedang tidak dapat dijangkau.');
  }

  if (upstream.status >= 300 && upstream.status < 400 && upstream.status !== 304) {
    return jsonError(502, 'Layanan API mengirim pengalihan yang tidak didukung.');
  }

  const response = createProxyResponse(upstream, upstreamRequest.url);
  return response ?? jsonError(502, 'Respons API memiliki lokasi pengalihan yang tidak diizinkan.');
}
