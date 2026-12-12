import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const functionSource = await readFile(new URL('../functions/api/[[path]].js', import.meta.url), 'utf8');
const functionModuleUrl = `data:text/javascript;base64,${Buffer.from(functionSource).toString('base64')}`;
const { onRequest } = await import(functionModuleUrl);
const API_ORIGIN = 'https://upstream.test';

function contextFor({ method = 'GET', path = '/api/v1/health', headers = {}, body } = {}) {
  const request = new Request(`https://kuliahmate.pages.dev${path}`, {
    method,
    headers,
    ...(body === undefined ? {} : { body, duplex: 'half' }),
  });
  return { request, env: { API_ORIGIN } };
}

test('meneruskan path, query, method, body, dan header autentikasi yang diperlukan', async (t) => {
  let capturedRequest;
  t.mock.method(globalThis, 'fetch', async (request) => {
    capturedRequest = request;
    return new Response('{"success":true}', { status: 201 });
  });

  const response = await onRequest(contextFor({
    method: 'PATCH',
    path: '/api/v1/tasks/42/status?source=web&keep=a%2Fb',
    headers: {
      accept: 'application/json',
      authorization: 'Bearer test-access-token',
      connection: 'keep-alive, x-hop-secret',
      cookie: 'kuliahmate_session=test-session-cookie',
      origin: 'https://kuliahmate.pages.dev',
      'x-hop-secret': 'must-not-forward',
    },
    body: '{"status":"selesai"}',
  }));

  assert.equal(capturedRequest.url, 'https://upstream.test/api/v1/tasks/42/status?source=web&keep=a%2Fb');
  assert.equal(capturedRequest.method, 'PATCH');
  assert.equal(await capturedRequest.text(), '{"status":"selesai"}');
  assert.equal(capturedRequest.headers.get('origin'), 'https://kuliahmate.pages.dev');
  assert.equal(capturedRequest.headers.get('cookie'), 'kuliahmate_session=test-session-cookie');
  assert.equal(capturedRequest.headers.get('authorization'), 'Bearer test-access-token');
  assert.equal(capturedRequest.headers.has('connection'), false);
  assert.equal(capturedRequest.headers.has('x-hop-secret'), false);
  assert.equal(response.status, 201);
  assert.equal(await response.text(), '{"success":true}');
});

test('mempertahankan header response dan setiap Set-Cookie secara terpisah', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => {
    const headers = new Headers({
      connection: 'keep-alive, x-hop-secret',
      'content-type': 'application/json',
      location: 'https://upstream.test/api/v1/notes/123?view=full',
      'x-upstream-result': 'retained',
      'x-hop-secret': 'removed',
    });
    headers.append('set-cookie', 'kuliahmate_session=one; Path=/api/v1; HttpOnly; Secure; SameSite=Lax');
    headers.append('set-cookie', 'preference=two; Path=/; HttpOnly; Secure; SameSite=Lax');
    return new Response('{"user":"ok"}', { status: 200, headers });
  });

  const response = await onRequest(contextFor());
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('x-upstream-result'), 'retained');
  assert.equal(response.headers.get('location'), '/api/v1/notes/123?view=full');
  assert.equal(response.headers.has('connection'), false);
  assert.equal(response.headers.has('x-hop-secret'), false);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(response.headers.getSetCookie(), [
    'kuliahmate_session=one; Path=/api/v1; HttpOnly; Secure; SameSite=Lax',
    'preference=two; Path=/; HttpOnly; Secure; SameSite=Lax',
  ]);
  assert.equal(await response.text(), '{"user":"ok"}');
});

test('tidak mengikuti atau meneruskan redirect yang dapat mengekspos origin upstream', async (t) => {
  let requestedRedirectMode;
  t.mock.method(globalThis, 'fetch', async (request) => {
    requestedRedirectMode = request.redirect;
    return new Response(null, {
      status: 302,
      headers: { location: 'https://upstream.test/login?internal=detail' },
    });
  });

  const response = await onRequest(contextFor());
  const body = await response.text();
  assert.equal(requestedRedirectMode, 'manual');
  assert.equal(response.status, 502);
  assert.equal(response.headers.has('location'), false);
  assert.equal(body.includes('upstream.test'), false);
  assert.equal(body.includes('internal'), false);
});

test('menolak Location absolut di luar origin API', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('created', {
    status: 201,
    headers: { location: 'https://external.test/account/123' },
  }));

  const response = await onRequest(contextFor({ method: 'POST', body: '{}' }));
  const body = await response.text();
  assert.equal(response.status, 502);
  assert.equal(response.headers.has('location'), false);
  assert.equal(body.includes('external.test'), false);
});

test('mengembalikan error umum untuk origin tidak valid dan upstream yang gagal', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('sensitive upstream host and credentials');
  });

  const missingOrigin = await onRequest({ request: contextFor().request, env: {} });
  assert.equal(missingOrigin.status, 500);
  assert.equal((await missingOrigin.text()).includes('credentials'), false);
  assert.equal(fetchMock.mock.callCount(), 0);

  const upstreamFailure = await onRequest(contextFor());
  const body = await upstreamFailure.text();
  assert.equal(upstreamFailure.status, 502);
  assert.equal(body.includes('sensitive upstream host'), false);
  assert.equal(body.includes('credentials'), false);
});

test('menolak API_ORIGIN non-HTTPS dan path di luar /api tanpa memanggil upstream', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => new Response('unexpected'));
  const request = contextFor({ path: '/api/v1/health' }).request;

  const insecureOrigin = await onRequest({ request, env: { API_ORIGIN: 'http://upstream.test' } });
  const wrongPath = await onRequest({
    request: contextFor({ path: '/assets/app.js' }).request,
    env: { API_ORIGIN },
  });

  assert.equal(insecureOrigin.status, 500);
  assert.equal(wrongPath.status, 404);
  assert.equal(fetchMock.mock.callCount(), 0);
});
