// Publication history is server-owned and independent of editor imports.
// Old public articles have unknown first-publication dates; never fabricate them.
const stationSelect = (row) => `
  FROM json_each(${row}.data, '$.stations') AS s
  WHERE ${row}.published = 1 AND s.type = 'object'
    AND COALESCE(json_extract(s.value, '$.draft'), 0) = 0
    AND length(trim(CAST(json_extract(s.value, '$.id') AS TEXT))) > 0
    AND CAST(json_extract(s.value, '$.id') AS TEXT) NOT IN ('.', '..')
    AND length(trim(json_extract(s.value, '$.name'))) > 0
    AND length(trim(json_extract(s.value, '$.summary'))) > 0
    AND instr(json_extract(s.value, '$.summary'), '[') = 0`;
const content = `json_array(json_extract(s.value, '$.name'),
  json_extract(s.value, '$.summary'), json_extract(s.value, '$.source'),
  json_extract(s.value, '$.date'), json_extract(s.value, '$.breaking'))`;
const stationId = "CAST(json_extract(s.value, '$.id') AS TEXT)";
const rememberOld = `INSERT INTO news_publication
  (edition, station, published_at, modified_at, content)
  SELECT OLD.id, ${stationId}, NULL, NULL, ${content} ${stationSelect('OLD')}
  ON CONFLICT(edition, station) DO NOTHING;`;
const recordNew = `INSERT INTO news_publication
  (edition, station, published_at, modified_at, content)
  SELECT NEW.id, ${stationId}, NEW.updated_at, NEW.updated_at, ${content} ${stationSelect('NEW')}
  ON CONFLICT(edition, station) DO UPDATE SET
    modified_at = excluded.modified_at, content = excluded.content
  WHERE news_publication.content IS NOT excluded.content;`;

export const NEWS_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS news_publication (
    edition TEXT NOT NULL, station TEXT NOT NULL,
    published_at INTEGER, modified_at INTEGER, content TEXT NOT NULL,
    PRIMARY KEY (edition, station))`,
  `CREATE TRIGGER IF NOT EXISTS news_publication_insert
    AFTER INSERT ON editions BEGIN ${recordNew} END`,
  `CREATE TRIGGER IF NOT EXISTS news_publication_update
    AFTER UPDATE OF data, published ON editions BEGIN ${rememberOld} ${recordNew} END`,
  `CREATE TRIGGER IF NOT EXISTS news_publication_delete
    AFTER DELETE ON editions BEGIN ${rememberOld} END`,
];

export const publicationKey = (edition, station) => JSON.stringify([edition, String(station)]);

export async function loadNewsPublication(env) {
  if (!env.DB) return new Map();
  const { results } = await env.DB.prepare(
    'SELECT n.edition, n.station, n.published_at, n.modified_at FROM news_publication n JOIN editions e ON e.id = n.edition WHERE e.published = 1'
  ).all();
  return new Map(results.map(row => [publicationKey(row.edition, row.station), row]));
}
