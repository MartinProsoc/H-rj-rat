export function newsKey(edition, station) {
  return JSON.stringify([edition, String(station)]);
}

export function cleanPredecessor(value) {
  if (typeof value?.ed !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value.ed) ||
      typeof value.sid !== 'string' || !value.sid || value.sid.length > 200 ||
      value.sid === '.' || value.sid === '..') return null;
  return { ed: value.ed, sid: value.sid };
}

export function storyTimeline(catalog, edition, station) {
  const start = newsKey(edition, station);
  const articles = new Map(catalog.map((entry) => [newsKey(entry.edition, entry.station), entry]));
  if (!articles.has(start)) return [];

  const next = new Map();
  for (const [key, entry] of articles) {
    if (!entry.prev) continue;
    const previous = newsKey(entry.prev.ed, entry.prev.sid);
    if (!articles.has(previous) || previous === key) continue;
    if (!next.has(previous)) next.set(previous, []);
    next.get(previous).push(key);
  }

  const seen = new Set([start]);
  const pending = [start];
  while (pending.length) {
    const key = pending.pop();
    const prev = articles.get(key).prev;
    const neighbours = next.get(key) || [];
    const previous = prev && newsKey(prev.ed, prev.sid);
    for (const neighbour of previous ? [previous, ...neighbours] : neighbours) {
      if (!seen.has(neighbour) && articles.has(neighbour)) {
        seen.add(neighbour);
        pending.push(neighbour);
      }
    }
  }

  if (seen.size < 2) return [];
  return [...seen].map((key) => articles.get(key))
    .sort((a, b) => a.order.localeCompare(b.order) || a.title.localeCompare(b.title, 'hu'));
}

function fold(value) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('hu');
}

export function findNews(catalog, query) {
  const words = [...new Set(fold(query).trim().split(/\s+/).filter(Boolean))];
  if (!words.length) return [];

  return catalog.flatMap((entry) => {
    const title = fold(entry.title);
    const categories = fold(entry.topics.join(' '));
    const text = fold(entry.text);
    let score = 0;
    for (const word of words) {
      if (title.includes(word)) score += 4;
      else if (categories.includes(word)) score += 2;
      else if (text.includes(word)) score += 1;
      else return [];
    }
    return [{ entry, score }];
  }).sort((a, b) => b.score - a.score || b.entry.order.localeCompare(a.entry.order) ||
    a.entry.title.localeCompare(b.entry.title, 'hu')).map(({ entry }) => entry);
}
