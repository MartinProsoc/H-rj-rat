import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { newsCatalog, searchDocument, articleDocument } from '../src/seo.js';
import { findNews, storyTimeline } from '../src/news-discovery.js';
import { ARTICLE_READS_SCHEMA, DAILY_ARTICLE_READS_SCHEMA, recentArticleReads, recordArticleRead } from '../src/article-reads.js';

const maps = { editions: {
  '2026-10': { year: 2026, month: 'Október', lines: [{ name: 'Közlekedés', stops: ['elso'] }], stations: [
    { id: 'elso', name: 'Győri vasút', summary: 'Indul az átépítés.', date: 'Okt. 2.' },
    { id: 'titkos', name: 'Győri vasút titkos híre', summary: 'Piszkozat', draft: true },
  ] },
  '2026-11': { year: 2026, month: 'November', lines: [], stations: [
    { id: 'egyedi-masodik', individual: true, name: 'Új állomás Győrben', summary: 'Folytatódik a vasúti munka.', date: '2026-11-02', prev: { ed: '2026-10', sid: 'elso' } },
    { id: 'harmadik', name: 'Elindult a próbaüzem', summary: 'Elkészült az állomás.', date: 'Nov. 3.', prev: { ed: '2026-11', sid: 'egyedi-masodik' } },
    { id: 'mas', name: 'Másik hír', summary: 'Eltávolított előzmény.', prev: { ed: '2026-10', sid: 'titkos' } },
  ] },
} };

test('search combines public map stops and individual articles', () => {
  const catalog = newsCatalog(maps);
  assert.deepEqual(findNews(catalog, 'gyor vasut').map(x => x.station), ['elso', 'egyedi-masodik']);
  assert.deepEqual(findNews(catalog, 'kozlekedes').map(x => x.station), ['elso']);
  const html = searchDocument(maps, 'gyor vasut');
  assert.match(html, /\/\?ho=2026-10#m-elso/);
  assert.match(html, /href="\/hirek\/2026-11\/egyedi-masodik"/);
  assert.doesNotMatch(html, /titkos híre/);
  assert.match(searchDocument(maps, '<script>'), /&lt;script&gt;/);
  assert.doesNotMatch(searchDocument(maps, '<script>'), /<script>/);
});

test('the timeline is ordered and includes forward, backward and cross-type links', () => {
  const expected = ['elso', 'egyedi-masodik', 'harmadik'];
  const catalog = newsCatalog(maps);
  assert.deepEqual(storyTimeline(catalog, '2026-10', 'elso').map(x => x.station), expected);
  assert.deepEqual(storyTimeline(catalog, '2026-11', 'harmadik').map(x => x.station), expected);
  assert.deepEqual(storyTimeline(catalog, '2026-11', 'mas'), []);
  const first = catalog.find(x => x.station === 'elso');
  first.prev = { ed: '2026-11', sid: 'harmadik' };
  assert.deepEqual(storyTimeline(catalog, '2026-11', 'harmadik').map(x => x.station), expected);
  const { html } = articleDocument(maps, '/hirek/2026-10/elso', 'https://hirjarat.hu');
  assert.match(html, /Mi történt azóta\?/);
  assert.match(html, /aria-current="true">Győri vasút/);
  assert.match(html, /href="\/hirek\/2026-11\/harmadik"/);
});

test('daily reads supplement lifetime totals and use Budapest calendar days', async () => {
  const db = new DatabaseSync(':memory:');
  db.exec(ARTICLE_READS_SCHEMA);
  db.exec(DAILY_ARTICLE_READS_SCHEMA);
  db.prepare('INSERT INTO article_reads VALUES (?,?,?)').run('2026-10', 'elso', 100);
  const insert = db.prepare('INSERT INTO article_reads_daily VALUES (?,?,?,?)');
  insert.run('2026-10-25', '2026-10', 'elso', 1);
  insert.run('2026-11-25', '2026-10', 'elso', 5);
  insert.run('2026-11-29', '2026-10', 'elso', 2);
  insert.run('2026-12-05', '2026-10', 'elso', 3);
  const prepare = (sql, args = []) => ({
    bind: (...values) => prepare(sql, values),
    run: () => ({ meta: db.prepare(sql).run(...args) }),
    all: () => ({ results: db.prepare(sql).all(...args) }),
  });
  const env = { DB: { prepare, batch: async statements => statements.map(statement => statement.run()) } };
  const now = Date.parse('2026-12-04T23:10:00Z');
  const weekly = await recentArticleReads(env, 7, now);
  assert.equal(weekly.start, '2026-11-29');
  assert.equal(weekly.end, '2026-12-05');
  assert.deepEqual(weekly.totals.map(row => ({ ...row })), [{ edition: '2026-10', station: 'elso', reads: 5 }]);
  assert.equal((await recentArticleReads(env, 30, now)).totals[0].reads, 10);
  assert.equal(await recordArticleRead(env, { edition: '2026-10', station: 'titkos' }, async () => maps), 404);
  assert.equal(await recordArticleRead(env, { edition: '2026-10', station: 'elso' }, async () => maps), 200);
  assert.equal(db.prepare('SELECT reads FROM article_reads').get().reads, 101);
  assert.equal(db.prepare('SELECT SUM(reads) AS total FROM article_reads_daily').get().total, 12);
  db.close();
});

test('Worker serves search and follow-up links and protects the readership report', async () => {
  const { default: worker } = await import('../src/index.js');
  const db = new DatabaseSync(':memory:');
  const prepare = (sql, args = []) => ({
    bind: (...values) => prepare(sql, values),
    run: async () => ({ meta: db.prepare(sql).run(...args) }),
    first: async () => db.prepare(sql).get(...args) || null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
  });
  const env = {
    DB: { prepare, batch: async statements => Promise.all(statements.map(statement => statement.run())) },
    ASSETS: { fetch: async req => String(req.url || req).endsWith('/adatok/terkep.json') ? Response.json(maps) : new Response('', { status: 404 }) },
  };
  const get = path => worker.fetch(new Request('https://hirjarat.hu' + path), env);
  const search = await get('/kereses?q=gyor');
  assert.equal(search.status, 200);
  assert.match(search.headers.get('content-security-policy'), /form-action 'self'/);
  assert.match(await search.text(), /Győri vasút/);
  const report = await get('/api/admin/article-read-report');
  assert.equal(report.status, 403);
  const followups = await (await get('/api/news-followups?edition=2026-10')).json();
  assert.deepEqual(followups.links, { elso: '/hirek/2026-10/elso#hj-timeline-title' });
  db.close();
});
