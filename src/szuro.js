// Automatikus szűrő a hozzászólásokhoz és a megjelenő nevekhez.
// A gyanús hozzászólás nem vész el: rejtve mentődik, és a szerkesztő a Moderálás oldalon dönt róla.
// A listát nyugodtan lehet bővíteni; a minták ékezet nélküli, kisbetűs szavak elejére illeszkednek.

// Szótövek: a szó elejére illeszkednek (a toldalékos alakokat is megfogják).
const DURVA = [
  // magyar
  'kurv', 'geci', 'fasz(?!en|erk|obr|all|ar)', 'pics[aá]', 'pinad', 'buzi', 'kocsog', 'basz(?!k)', 'bazd', 'bazm',
  'szop(?!ran|tat|rob)', 'ribanc', 'szarhazi', 'seggfej', 'segglyuk', 'retardalt', 'dogolj', 'doglj', 'rohadek',
  'neger', 'zsidoz', 'ciganyoz',
  // angol
  'fuck', 'shit', 'cunt', 'bitch', 'whore', 'slut', 'fagg', 'nigg', 'retard', 'asshole', 'motherf', 'dickhead',
];
// Csak pontos szóként, ékezetekkel együtt (pl. a „szár” nem akad fenn, a „szar” igen).
const PONTOS = ['fag', 'kys', 'szar', 'szarok', 'szaros', 'leszarom', 'dick'];
// Kifejezések (szóközzel elválasztva, ékezet nélkül).
const KIFEJEZES = [
  'kurva anyad', 'anyad picsa', 'budos zsido', 'budos cigany', 'rohadt cigany', 'rohadt zsido',
  'dogolj meg', 'oljetek meg', 'meg kene olni', 'kill yourself', 'go die',
];
// A szerkesztőségnek fenntartott nevek (csak a megjelenő névnél).
const FOGLALT = ['hirjarat', 'admin', 'moderator', 'szerkeszto', 'szerkesztoseg', 'support', 'noreply', 'rendszer', 'system'];

const DURVA_RE = new RegExp('^(?:' + DURVA.join('|') + ')');
const PONTOS_SET = new Set(PONTOS);
const LINK_RE = /(https?:\/\/|www\.|\b[a-z0-9-]{2,}\.(?:hu|com|net|org|io|ly|me|ru|info|xyz|top|site|online|shop)\b)/i;
const EMAIL_RE = /[^\s@]+@[^\s@]+\.[a-z]{2,}/i;
const TEL_RE = /(?:\+36|06)[\s\/-]?\d{1,2}[\s\/-]?\d{3}[\s-]?\d{3,4}/;

// Kisbetű, ékezet nélkül, a gyakori trükkök (k.u.r.v.a, kuuurva, 4 = a, 0 = o) kiegyenlítésével.
// Unicode-trükkök ellen: a teljes szélességű/díszes betűk (NFKC), a láthatatlan jelek és a latinra
// hasonlító cirill/görög betűk (pl. cirill „а” az „admin”-ban) is a sima latin alakra esnek.
const HASONMAS = {
  а: 'a', в: 'b', е: 'e', ё: 'e', к: 'k', м: 'm', н: 'h', о: 'o', р: 'p', с: 'c', т: 't', у: 'y', х: 'x', і: 'i', ї: 'i', ј: 'j', ѕ: 's', ԁ: 'd', ɡ: 'g', ı: 'i',
  А: 'a', В: 'b', Е: 'e', Ё: 'e', К: 'k', М: 'm', Н: 'h', О: 'o', Р: 'p', С: 'c', Т: 't', У: 'y', Х: 'x', І: 'i', Ј: 'j', Ѕ: 's',
  α: 'a', β: 'b', ε: 'e', η: 'n', ι: 'i', κ: 'k', ν: 'v', ο: 'o', ρ: 'p', τ: 't', υ: 'u', χ: 'x', ς: 's',
  Α: 'a', Β: 'b', Ε: 'e', Ζ: 'z', Η: 'h', Ι: 'i', Κ: 'k', Μ: 'm', Ν: 'n', Ο: 'o', Ρ: 'p', Τ: 't', Υ: 'y', Χ: 'x',
};
// NFKC, láthatatlan jelek nélkül, a hasonmás betűk latinra cserélve (a nagybetűket kisbetűsítés előtt, mert pl. a görög „Η” H-nak látszik).
function latin(text) {
  return String(text || '').normalize('NFKC')
    .replace(/[\p{Cc}\p{Cf}]/gu, '')
    .replace(/[\u0370-\u03ff\u0400-\u04ff\u0500-\u052f\u0131\u0261]/g, (c) => HASONMAS[c] || c)
    .toLowerCase();
}
function normalize(text) {
  return latin(text)
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[0134@$5]/g, (c) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', '@': 'a', $: 's', 5: 's' })[c])
    .replace(/([a-z])\1{2,}/g, '$1');
}
function words(norm) {
  // az egybetűs, pontokkal/szóközökkel széthúzott szavakat (k u r v a) összevonjuk
  const joined = norm.replace(/\b([a-z])(?:[\s.*_-]+([a-z])\b)+/g, (m) => m.replace(/[\s.*_-]+/g, ''));
  return joined.split(/[^a-z]+/).filter(Boolean);
}

function durva(text) {
  const norm = normalize(text);
  const ws = words(norm);
  if (ws.some((w) => DURVA_RE.test(w))) return true;
  if (latin(text).split(/[^a-záéíóöőúüű]+/).some((w) => PONTOS_SET.has(w))) return true;
  const flat = ' ' + ws.join(' ') + ' ';
  return KIFEJEZES.some((k) => flat.includes(' ' + k));
}

// Hozzászólás: üres szöveg, ha rendben van, különben az ok (ezt látja a szerkesztő).
export function checkComment(text) {
  const okok = [];
  if (durva(text)) okok.push('durva vagy sértő szó');
  if (LINK_RE.test(text.replace(EMAIL_RE, ''))) okok.push('link');
  if (EMAIL_RE.test(text) || TEL_RE.test(text)) okok.push('e-mail-cím vagy telefonszám');
  const betuk = text.replace(/[^A-Za-zÀ-ž]/g, '');
  if (betuk.length >= 20 && betuk.replace(/[^A-ZÀ-Þ]/g, '').length / betuk.length > 0.7) okok.push('csupa nagybetű');
  if (/(.)\1{9,}/.test(text)) okok.push('ismétlődő karakterek');
  return okok.join(', ');
}

// Megjelenő név: üres szöveg, ha rendben van, különben a hibaüzenet.
export function checkName(name, { admin = false } = {}) {
  if (durva(name)) return 'Ezt a nevet nem választhatod. Kérlek, válassz másikat.';
  if (LINK_RE.test(name) || EMAIL_RE.test(name) || TEL_RE.test(name)) return 'A név nem tartalmazhat linket, e-mail-címet vagy telefonszámot.';
  if (!admin) {
    const tomor = words(normalize(name)).join('');
    if (FOGLALT.some((f) => tomor.includes(f))) return 'Ez a név a szerkesztőségnek van fenntartva. Kérlek, válassz másikat.';
  }
  return '';
}
