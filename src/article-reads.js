export const ARTICLE_READS_SCHEMA = `CREATE TABLE IF NOT EXISTS article_reads (
  edition TEXT NOT NULL,
  station TEXT NOT NULL,
  reads INTEGER NOT NULL,
  PRIMARY KEY (edition, station)
)`;

const isEdition = (edition) => typeof edition === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(edition);
const individualId = /^egyedi-([a-f0-9-]{36})$/;
const hasSummary = (station) => {
  const summary = String(station?.summary || '').trim();
  return !station?.draft && String(station?.name || '').trim() && summary && !summary.includes('[');
};

async function readableMapStations(env, edition, loadMaps) {
  const maps = await loadMaps(env, false);
  return (maps.editions[edition]?.stations || []).filter(hasSummary).map((station) => String(station.id));
}

export async function recordArticleRead(env, body, loadMaps) {
  const { edition, station } = body || {};
  if (!isEdition(edition) || typeof station !== 'string' || !station || station.length > 200 ||
      station === '.' || station === '..') return 400;

  const individual = station.match(individualId);
  if (individual) {
    const { meta } = await env.DB.prepare(
      'INSERT INTO article_reads (edition, station, reads) ' +
      'SELECT month, ?, 1 FROM individual_news WHERE id = ? AND month = ? AND live IS NOT NULL ' +
      'ON CONFLICT(edition, station) DO UPDATE SET reads = reads + 1'
    ).bind(station, individual[1], edition).run();
    return meta.changes ? 200 : 404;
  }

  if (!(await readableMapStations(env, edition, loadMaps)).includes(station)) return 404;
  await env.DB.prepare(
    'INSERT INTO article_reads (edition, station, reads) VALUES (?, ?, 1) ' +
    'ON CONFLICT(edition, station) DO UPDATE SET reads = reads + 1'
  ).bind(edition, station).run();
  return 200;
}

export async function mapArticleReads(env, edition, loadMaps) {
  if (!isEdition(edition)) return null;
  const [stations, { results }] = await Promise.all([
    readableMapStations(env, edition, loadMaps),
    env.DB.prepare('SELECT station, reads FROM article_reads WHERE edition = ?').bind(edition).all(),
  ]);
  const totals = new Map(results.map(({ station, reads }) => [station, reads]));
  return Object.fromEntries(stations.map((station) => [station, totals.get(station) ?? 0]));
}
