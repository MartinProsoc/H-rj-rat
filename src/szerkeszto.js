// A szerkesztő munkapéldányai és képei az admin felületen maradnak.
export const EDITOR_SCHEMA = [
  'CREATE TABLE IF NOT EXISTS editor_editions (id TEXT PRIMARY KEY, data TEXT NOT NULL, revision TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS editor_images (id TEXT PRIMARY KEY, jpeg BLOB NOT NULL)',
];

const MAX_IMAGE = 1500000;
const STALE = 'A munkapéldányt közben máshol módosították. Ments biztonsági másolatot, majd töltsd újra az oldalt.';

function pick(object, keys) {
  return Object.fromEntries(keys.filter((key) => object[key] !== undefined).map((key) => [key, object[key]]));
}

function publicEdition(ed) {
  const stations = ed.stations.filter((s) => !s.draft).map((s) =>
    pick(s, ['id', 'date', 'name', 'x', 'y', 'side', 'bend', 'summary', 'source', 'breaking', 'star', 'prev', 'individualId']));
  const draftIds = new Set(ed.stations.filter((s) => s.draft).map((s) => s.id));
  const lines = ed.lines.map((l) => ({
    ...pick(l, ['id', 'code', 'name', 'color', 'dashed', 'wps']),
    stops: l.stops.filter((id) => !draftIds.has(id)),
  }));
  return { ...pick(ed, ['id', 'year', 'month', 'title', 'eyebrow', 'badge', 'subtitle', 'handle', 'theme']),
    lines, stations, autoLayout: false };
}

export async function editorApi(req, env, path, { json, err, readJson, loadMaps, cleanEdition }) {
  const method = req.method;
  const db = env.DB;
  if (path === '/api/admin/editor' && method === 'GET') {
    const [maps, live, working] = await Promise.all([
      loadMaps(env, true),
      loadMaps(env, false),
      db.prepare('SELECT id, data, revision FROM editor_editions').all(),
    ]);
    const revisions = {};
    for (const row of working.results) {
      maps.editions[row.id] = JSON.parse(row.data);
      revisions[row.id] = row.revision;
    }
    return json({ editions: maps.editions, revisions, published: Object.keys(live.editions) });
  }
  if (path === '/api/admin/editor/images' && method === 'POST') {
    if (req.headers.get('content-type') !== 'image/jpeg') return err(415, 'Csak JPEG-kép tölthető fel.');
    if (Number(req.headers.get('content-length')) > MAX_IMAGE) return err(413, 'A kép túl nagy.');
    const bytes = new Uint8Array(await req.arrayBuffer());
    if (bytes.length > MAX_IMAGE) return err(413, 'A kép túl nagy.');
    if (bytes.length < 4 || bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255) return err(400, 'Hibás JPEG-kép.');
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    const id = Array.from(hash, (byte) => byte.toString(16).padStart(2, '0')).join('');
    await db.prepare('INSERT OR IGNORE INTO editor_images (id, jpeg) VALUES (?, ?)').bind(id, bytes.buffer).run();
    return json({ id });
  }
  const image = path.match(/^\/api\/admin\/editor\/images\/([a-f0-9]{64})$/);
  if (image && method === 'GET') {
    const row = await db.prepare('SELECT jpeg FROM editor_images WHERE id = ?').bind(image[1]).first();
    if (!row) return err(404, 'A kép nem található.');
    return new Response(new Uint8Array(row.jpeg), { headers: {
      'content-type': 'image/jpeg', 'x-content-type-options': 'nosniff', 'cache-control': 'no-store',
    } });
  }

  const edition = path.match(/^\/api\/admin\/editor\/(\d{4}-(?:0[1-9]|1[0-2]))(?:\/(publish))?$/);
  if (!edition) return err(404, 'Nincs ilyen végpont.');
  const [, id, action] = edition;
  const body = await readJson(req);
  if (!body || !(body.revision === null || /^[a-f0-9-]{36}$/.test(body.revision))) return err(400, 'Hiányzik a mentés verziója.');
  if (action === 'publish' && method === 'POST') {
    const working = await db.prepare('SELECT data FROM editor_editions WHERE id = ? AND revision = ?')
      .bind(id, body.revision).first();
    if (!working) return err(409, STALE);
    const ed = publicEdition(JSON.parse(working.data));
    if (!ed.stations.length || ed.stations.some((s) => !String(s.name || '').trim())) {
      return err(400, 'A közzétételhez legalább egy névvel ellátott, kész megálló szükséges.');
    }
    const result = await db.prepare(
      'INSERT INTO editions (id, data, published, updated_at) ' +
      'SELECT id, ?, 1, ? FROM editor_editions WHERE id = ? AND revision = ? ' +
      'ON CONFLICT(id) DO UPDATE SET data = excluded.data, published = 1, updated_at = excluded.updated_at'
    ).bind(JSON.stringify(ed), Date.now(), id, body.revision).run();
    return result.meta.changes ? json({ ok: true }) : err(409, STALE);
  }
  if (!action && method === 'DELETE') {
    const result = await db.prepare('DELETE FROM editor_editions WHERE id = ? AND revision = ?').bind(id, body.revision).run();
    return result.meta.changes ? json({ ok: true }) : err(409, STALE);
  }
  if (!action && method === 'PUT') {
    const ed = cleanEdition(body.data, id);
    if (!ed || !ed.stations.every((s) => s && typeof s === 'object') ||
        !ed.lines.every((l) => l && Array.isArray(l.stops))) return err(400, 'Hibás térképadat.');
    const data = JSON.stringify(ed);
    if (new TextEncoder().encode(data).length > 300000) return err(413, 'A kiadás képek nélkül legfeljebb 300 KB lehet.');
    const revision = crypto.randomUUID();
    const result = await db.prepare(
      'INSERT INTO editor_editions (id, data, revision) ' +
      'SELECT ?, ?, ? WHERE ? IS NULL OR EXISTS (SELECT 1 FROM editor_editions WHERE id = ? AND revision = ?) ' +
      'ON CONFLICT(id) DO UPDATE SET data = excluded.data, revision = excluded.revision WHERE editor_editions.revision = ?'
    ).bind(id, data, revision, body.revision, id, body.revision, body.revision).run();
    if (result.meta.changes) return json({ revision });
    // Egy megszakadt kapcsolat után ugyanaz a mentés már ott lehet az adatbázisban.
    const existing = await db.prepare('SELECT revision FROM editor_editions WHERE id = ? AND data = ?').bind(id, data).first();
    return existing ? json(existing) : err(409, STALE);
  }
  return err(404, 'Nincs ilyen végpont.');
}
