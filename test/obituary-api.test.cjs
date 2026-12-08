const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
// Compile the dependency-free client helper without starting Next.js.
const { outputText } = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../src/lib/obituary-api.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const api = { exports: {} };
new Function('module', 'exports', outputText)(api, api.exports);
const { obituaryApiUrl, searchObituaries, getObituary } = api.exports;
const record = { id: 'archive-123', person: 'Example record', source: 'db' };
const payload = { total: 1, count: 1, limit: 12, offset: 0, results: [record], warnings: [] };

test('direct browser API origin and encoded search parameters', t => {
  const original = process.env.NEXT_PUBLIC_OBITUARY_API_URL;
  t.after(() => { if (original === undefined) delete process.env.NEXT_PUBLIC_OBITUARY_API_URL; else process.env.NEXT_PUBLIC_OBITUARY_API_URL = original; });
  process.env.NEXT_PUBLIC_OBITUARY_API_URL = 'https://api-obits.fairviewoklibrary.org/';
  const url = obituaryApiUrl('/obituary/search', new URLSearchParams({ q: 'A & B', source: 'archive', limit: '12', offset: '24' }));
  assert.equal(url.origin, 'https://api-obits.fairviewoklibrary.org');
  assert.equal(url.pathname, '/obituary/search');
  assert.equal(url.searchParams.get('q'), 'A & B');
  assert.equal(url.searchParams.get('offset'), '24');
  process.env.NEXT_PUBLIC_OBITUARY_API_URL = 'https://api-obits.fairviewoklibrary.org/obituary/search';
  assert.throws(() => obituaryApiUrl('/obituary/search'), /not configured/);
});
test('search calls Express without browser credentials and returns pagination and warnings', async t => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url.pathname, '/obituary/search');
    assert.equal(options.credentials, 'omit');
    assert.equal(url.searchParams.get('first_name'), 'Example');
    return Response.json(payload);
  });
  assert.deepEqual(await searchObituaries(new URLSearchParams({ first_name: 'Example' })), payload);
});
test('individual record requests use the Express record endpoint', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url.pathname, '/obituary/archive-123');
    return Response.json({ record });
  });
  assert.deepEqual(await getObituary('archive-123'), record);
});
test('invalid IDs never trigger requests; missing records return null', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => Response.json({ message: 'Record not found.' }, { status: 404 }));
  assert.equal(await getObituary('../search'), null);
  assert.equal(mock.mock.callCount(), 0);
  assert.equal(await getObituary('archive-123'), null);
});
test('backend errors and non-JSON gateway errors are handled', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => Response.json({ message: 'Archive unavailable.' }, { status: 503 }));
  await assert.rejects(searchObituaries(new URLSearchParams()), /Archive unavailable/);
  mock.mock.mockImplementation(async () => new Response('gateway failure', { status: 502 }));
  await assert.rejects(searchObituaries(new URLSearchParams()), /temporarily unavailable/);
});
test('bad payloads are rejected', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ results: [] }));
  await assert.rejects(searchObituaries(new URLSearchParams()), /unexpected response/);
});
test('cancellation propagates to the fetch request', async t => {
  t.mock.method(globalThis, 'fetch', async (_url, options) => new Promise((resolve, reject) => {
    options.signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true });
  }));
  const controller = new AbortController();
  const pending = searchObituaries(new URLSearchParams(), controller.signal);
  controller.abort();
  await assert.rejects(pending, { name: 'AbortError' });
});
