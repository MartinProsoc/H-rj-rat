export const ARTICLE_READS_SCHEMA = `CREATE TABLE IF NOT EXISTS article_reads (
  edition TEXT NOT NULL,
  station TEXT NOT NULL,
  reads INTEGER NOT NULL,
  PRIMARY KEY (edition, station)
)`;

export const DAILY_ARTICLE_READS_SCHEMA = `CREATE TABLE IF NOT EXISTS article_reads_daily (
  day TEXT NOT NULL,
  edition TEXT NOT NULL,
  station TEXT NOT NULL,
  reads INTEGER NOT NULL,
  PRIMARY KEY (day, edition, station)
)`;

const budapestDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Budapest', year: 'numeric', month: '2-digit', day: '2-digit',
});

function readingDay(now = Date.now()) {
  return budapestDate.format(now);
}

export async function recentArticleReads(env, days, now = Date.now()) {
  const end = readingDay(now);
  const start = new Date(Date.parse(end + 'T00:00:00Z') - (days - 1) * 86400000).toISOString().slice(0, 10);
  const { results } = await env.DB.prepare(
    'SELECT edition, station, SUM(reads) AS reads FROM article_reads_daily ' +
    'WHERE day BETWEEN ? AND ? GROUP BY edition, station'
  ).bind(start, end).all();
  return { start, end, totals: results };
}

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

  const day = readingDay();
  const individual = station.match(individualId);
  if (individual) {
    const [total] = await env.DB.batch([
      env.DB.prepare(
        'INSERT INTO article_reads (edition, station, reads) ' +
        'SELECT month, ?, 1 FROM individual_news WHERE id = ? AND month = ? AND live IS NOT NULL ' +
        'ON CONFLICT(edition, station) DO UPDATE SET reads = reads + 1'
      ).bind(station, individual[1], edition),
      env.DB.prepare(
        'INSERT INTO article_reads_daily (day, edition, station, reads) ' +
        'SELECT ?, month, ?, 1 FROM individual_news WHERE id = ? AND month = ? AND live IS NOT NULL ' +
        'ON CONFLICT(day, edition, station) DO UPDATE SET reads = reads + 1'
      ).bind(day, station, individual[1], edition),
    ]);
    return total.meta.changes ? 200 : 404;
  }

  if (!(await readableMapStations(env, edition, loadMaps)).includes(station)) return 404;
  await env.DB.batch([
    env.DB.prepare(
      'INSERT INTO article_reads (edition, station, reads) VALUES (?, ?, 1) ' +
      'ON CONFLICT(edition, station) DO UPDATE SET reads = reads + 1'
    ).bind(edition, station),
    env.DB.prepare(
      'INSERT INTO article_reads_daily (day, edition, station, reads) VALUES (?, ?, ?, 1) ' +
      'ON CONFLICT(day, edition, station) DO UPDATE SET reads = reads + 1'
    ).bind(day, edition, station),
  ]);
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
