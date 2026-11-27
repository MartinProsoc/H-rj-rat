import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import worker from '../src/index.js';

test('a webes szerkesztő munkapéldányai, képei és közzététele', async () => {
  const sqlite = new DatabaseSync(':memory:');
  class Statement {
    constructor(sql, args = []) { this.sql = sql; this.args = args; }
    bind(...args) { return new Statement(this.sql, args.map((x) => x instanceof ArrayBuffer ? new Uint8Array(x) : x)); }
    async first() { return sqlite.prepare(this.sql).get(...this.args) || null; }
    async all() { return { results: sqlite.prepare(this.sql).all(...this.args) }; }
    async run() { return { meta: sqlite.prepare(this.sql).run(...this.args) }; }
  }
  const env = {
    ADMIN_EMAILS: 'editor@example.com',
    DB: { prepare: (sql) => new Statement(sql), batch: (batch) => Promise.all(batch.map((s) => s.run())) },
    ASSETS: { fetch: async (req) => String(req.url || req).endsWith('/adatok/terkep.json')
      ? Response.json({ editions: {} }) : new Response('editor HTML') },
  };
  const site = 'https://hirjarat.hu';
  const editor = '/api/admin/editor';
  const month = editor + '/2026-11';
  async function call(path, { method = 'GET', user = 'editor', json, body, origin = site, type } = {}) {
    const headers = { origin };
    if (user) headers.cookie = 'hj_session=' + user;
    if (json !== undefined) { headers['content-type'] = 'application/json'; body = JSON.stringify(json); }
    if (type) headers['content-type'] = type;
    return worker.fetch(new Request(site + path, { method, headers, body }), env);
  }
  const publicMaps = async () => (await (await call('/api/terkep', { user: null })).json()).editions;
  await call(editor, { user: null });
  for (const name of ['editor', 'reader']) {
    const token = createHash('sha256').update(name).digest('base64url');
    sqlite.prepare('INSERT INTO users (id,email,name,created_at,last_seen) VALUES (?,?,?,?,?)')
      .run(name, name + '@example.com', name, Date.now(), Date.now());
    sqlite.prepare('INSERT INTO sessions (id,user_id,expires_at) VALUES (?,?,?)')
      .run(token, name, Date.now() + 60000);
  }
  assert.equal((await call('/szerkeszto', { user: null })).status, 302);
  assert.equal((await call('/szerkeszto.html', { user: 'reader' })).status, 403);
  const page = await call('/szerkeszto.html');
  assert.equal(page.status, 200);
  assert.equal(page.headers.get('cache-control'), 'no-store');
  assert.match(page.headers.get('content-security-policy'), /img-src 'self' data: blob:/);
  assert.equal((await call(editor, { user: 'reader' })).status, 403);
  assert.equal((await call(month, { method: 'PUT', json: {}, origin: 'https://elsewhere.example' })).status, 403);

  const jpeg = Uint8Array.from([255, 216, 255, 217]);
  const upload = () => call(editor + '/images', { method: 'POST', body: jpeg, type: 'image/jpeg' });
  const { id } = await (await upload()).json();
  assert.match(id, /^[a-f0-9]{64}$/);
  assert.equal((await (await upload()).json()).id, id);
  assert.equal((await call(editor + '/images/' + id, { user: 'reader' })).status, 403);
  const image = await call(editor + '/images/' + id);
  assert.equal(image.headers.get('content-type'), 'image/jpeg');
  assert.deepEqual(new Uint8Array(await image.arrayBuffer()), jpeg);

  const data = { title: 'November', stations: [
    { id: 's1', name: 'Első', img: { id } },
    { id: 's2', name: 'Második', draft: true, summary: 'Bizalmas munkajegyzet' },
  ], lines: [{ id: 'l1', name: 'Hírek', stops: ['s1', 's2'] }], slides: [{ type: 'cover' }], inbox: [{ title: 'Belső jegyzet' }] };
  const save = (revision, edition = data) => call(month, { method: 'PUT', json: { revision, data: edition } });
  const publish = (revision) => call(month + '/publish', { method: 'POST', json: { revision } });
  const saved = await save(null);
  assert.equal(saved.status, 200);
  const { revision } = await saved.json();
  assert.equal((await (await save(null)).json()).revision, revision);
  assert.deepEqual(await publicMaps(), {});
  const reopened = await (await call(editor)).json();
  assert.equal(reopened.editions['2026-11'].stations[0].img.id, id);
  assert.equal(reopened.editions['2026-11'].slides[0].type, 'cover');
  assert.equal((await publish(revision)).status, 200);
  let live = (await publicMaps())['2026-11'];
  assert.deepEqual(live.stations, [{ id: 's1', name: 'Első' }]);
  assert.deepEqual(live.lines[0].stops, ['s1']);
  assert.equal(live.inbox, undefined);
  assert.equal(live.slides, undefined);

  const [next, conflicting] = await Promise.all([save(revision, { ...data, title: 'Új cím' }), save(revision, { ...data, title: 'Ütköző cím' })]);
  assert.equal(next.status, 200);
  assert.equal(conflicting.status, 409);
  const nextVersion = (await next.json()).revision;
  assert.equal((await publicMaps())['2026-11'].title, 'November');
  assert.equal((await publish(revision)).status, 409);
  assert.equal((await publish(nextVersion)).status, 200);
  assert.equal((await publicMaps())['2026-11'].title, 'Új cím');
  assert.equal((await call(month, { method: 'DELETE', json: { revision: nextVersion } })).status, 200);
  assert.equal((await save(nextVersion, { ...data, title: 'Törölt változat' })).status, 409);
  assert.equal((await publicMaps())['2026-11'].title, 'Új cím');
  const fallback = await (await call(editor)).json();
  assert.deepEqual(fallback.editions['2026-11'].stations, [{ id: 's1', name: 'Első' }]);
  assert.equal(fallback.revisions['2026-11'], undefined);
});
