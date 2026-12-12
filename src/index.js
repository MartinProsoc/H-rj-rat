import { newsKey, storyTimeline } from './news-discovery.js';
import { ARTICLE_READS_SCHEMA, DAILY_ARTICLE_READS_SCHEMA, recordArticleRead, mapArticleReads, recentArticleReads } from './article-reads.js';
import { receiveCspReport } from './csp-report.js';
// Hírjárat szerver: fiókok (e-mail és Google), kommentek, mentett megállók, értesítő az új térképről.
// A statikus oldalt a Cloudflare assets szolgálja ki; ide az /api/* kérések és a nyitóoldal jutnak,
// a napi levélküldést pedig a cron indítja (scheduled).

import { checkComment, checkName } from './szuro.js';
import { EDITOR_SCHEMA, editorApi } from './szerkeszto.js';
import { cardHtml, sitemapXml, newsSitemapXml, articleDocument, archiveHtml, newsCatalog, searchDocument } from './seo.js';
import { NEWS_SCHEMA, loadNewsPublication } from './news-publication.js';
import { INDIVIDUAL_SCHEMA, individualApi, listIndividual, addIndividualToSeo } from './individual-news.js';
import { articlePreviewResponse, articleInstagramResponse } from './article-preview.js';
import { TEAM_SCHEMA, teamApi } from './editorial-team.js';
import { INCIDENT_SCHEMA, incidentApi } from './privacy-incidents.js';
import { securityMailBody } from './security-mail.js';
import { SECURITY_SCHEMA, staff, sessionAllowed, deviceLabel, securityApi, FRESH_MS, READER_MS } from './account-security.js';
import { ACCESS_SCHEMA, accessUser, accessApi, isBlocked, blockedMessage, canEdit, canModerate } from './account-access.js';
import { MANUAL_POLICY_SCHEMA, manualMailApi, activeManualMail, manualCounts } from './manual-policy-mail.js';

const NEWSLETTER_CONSENT_VERSION = '2026-12-03-v1';
const SESSION_COOKIE = 'hj_session';
const SESSION_DAYS = 90;
const LOGIN_LINK_MINUTES = 15;
const COMMENT_MAX = 1000;
const NAME_MAX = 40;
const FAVORITES_MAX = 500;
// A régóta nem használt fiókok törlése: ennyi nap után, előtte WARN_DAYS nappal figyelmeztető levél.
const INACTIVE_DAYS = 365;
const WARN_DAYS = 30;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS news_reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    edition TEXT NOT NULL, station TEXT NOT NULL, user_id TEXT NOT NULL,
    body TEXT NOT NULL, created_at INTEGER NOT NULL, resolved INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE,
    google_sub TEXT UNIQUE,
    name TEXT NOT NULL,
    notify INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    last_seen INTEGER,
    warned_at INTEGER,
    unsub TEXT)`,
  `CREATE TABLE IF NOT EXISTS newsletter_consent (
    user_id TEXT PRIMARY KEY,
    accepted_at INTEGER NOT NULL,
    version TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    expires_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS login_tokens (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    expires_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    edition TEXT NOT NULL,
    station TEXT NOT NULL,
    user_id TEXT NOT NULL,
    body TEXT NOT NULL,
    hidden INTEGER NOT NULL DEFAULT 0,
    flagged TEXT,
    created_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS comments_edition ON comments(edition, created_at)`,
  `CREATE TABLE IF NOT EXISTS reports (
    comment_id INTEGER NOT NULL,
    user_id TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (comment_id, user_id))`,
  `CREATE TABLE IF NOT EXISTS favorites (
    user_id TEXT NOT NULL,
    edition TEXT NOT NULL,
    station TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, edition, station))`,
  `CREATE TABLE IF NOT EXISTS rate (
    key TEXT NOT NULL,
    ts INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS rate_key ON rate(key, ts)`,
  `CREATE TABLE IF NOT EXISTS notified (
    user_id TEXT NOT NULL,
    edition TEXT NOT NULL,
    PRIMARY KEY (user_id, edition))`,
  `CREATE TABLE IF NOT EXISTS policy_notified (
    user_id TEXT NOT NULL,
    version TEXT NOT NULL,
    PRIMARY KEY (user_id, version))`,
  `CREATE TABLE IF NOT EXISTS editions (
    id TEXT PRIMARY KEY,
    data TEXT NOT NULL,
    published INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL)`,
  ...EDITOR_SCHEMA,
  ...NEWS_SCHEMA,
  ...INDIVIDUAL_SCHEMA,
  ARTICLE_READS_SCHEMA,
  DAILY_ARTICLE_READS_SCHEMA,
  ...INCIDENT_SCHEMA,
  ...SECURITY_SCHEMA,
  ...ACCESS_SCHEMA,
  ...TEAM_SCHEMA,
  ...MANUAL_POLICY_SCHEMA,
  `CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL)`,
];

let schemaReady = null;
function ensureSchema(env) {
  if (!schemaReady) {
    schemaReady = env.DB.batch(SCHEMA.map((s) => env.DB.prepare(s)))
      .catch((e) => { schemaReady = null; throw e; });
  }
  return schemaReady;
}

// ---------- segédfüggvények ----------

const now = () => Date.now();
const enc = new TextEncoder();

function b64url(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function randomToken(n = 32) { return b64url(crypto.getRandomValues(new Uint8Array(n))); }
async function sha256(text) { return b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(text)))); }

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY', 'strict-transport-security': 'max-age=31536000', ...headers } });
}
const err = (status, message) => json({ error: message }, status);

function getCookie(req, name) {
  const m = (req.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  try { return m ? decodeURIComponent(m[1]) : null; } catch { return null; }
}
function cookie(name, value, maxAge) {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}
function redirect(location, headers = {}) {
  return new Response(null, { status: 302, headers: { location, 'cache-control': 'no-store', ...headers } });
}

function validEmail(e) { return typeof e === 'string' && e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }
// NFKC + láthatatlan/irányváltó vezérlőjelek nélkül, így két név nem nézhet ki ugyanúgy eltérő bájtokkal.
function cleanName(n) { return Array.from(String(n || '').normalize('NFKC').replace(/\s+/g, ' ').replace(/[\p{Cc}\p{Cf}]/gu, (c) => c === '\u200d' || c === '\u200c' ? c : '').trim()).slice(0, NAME_MAX).join('').trim(); }
function validKey(k) { return typeof k === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(k); }
function isAdmin(env, user) {
  const list = String(env.ADMIN_EMAILS || '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean);
  return !!(user && user.email && list.includes(user.email.toLowerCase()));
}

// Egyszerű, adatbázisban számolt korlát: legfeljebb `max` kérés `windowMs` alatt.
async function limited(env, key, max, windowMs) {
  const time = now();
  // One SQLite write statement: simultaneous requests cannot all pass a stale count.
  const row = await env.DB.prepare('INSERT INTO rate (key, ts) SELECT ?, ? WHERE (SELECT COUNT(*) FROM rate WHERE key = ? AND ts > ?) < ? RETURNING ts').bind(key, time, key, time - windowMs, max).first();
  return !row;
}

async function sessionContext(req, env) {
  const token = getCookie(req, SESSION_COOKIE);
  if (!token) return null;
  const id = await sha256(token);
  const rawUser = await env.DB.prepare(
    'SELECT u.*, s.id AS security_session, a.created_at AS security_created, a.verified_version, a.pending_secret, a.pending_version, m.version AS mfa_version, nc.accepted_at AS newsletter_accepted_at FROM sessions s JOIN users u ON u.id = s.user_id LEFT JOIN session_security a ON a.session_id=s.id LEFT JOIN account_mfa m ON m.user_id=u.id LEFT JOIN newsletter_consent nc ON nc.user_id = u.id WHERE s.id = ? AND s.expires_at > ?'
  ).bind(id, now()).first();
  const user = await accessUser(env, rawUser);
  if (isBlocked(user) && !isAdmin(env, user)) return null;
  return user;
}
async function currentUser(req, env) {
  const user=await sessionContext(req,env);
  if(!sessionAllowed(user,staff(user,isAdmin(env,user))))return null;
  // Naponta egyszer feljegyezzük, hogy használja a fiókot; ezzel a törlési figyelmeztetés is lekerül.
  if (user && (!user.last_seen || user.last_seen < now() - 86400000 || user.warned_at)) {
    await env.DB.prepare('UPDATE users SET last_seen = ?, warned_at = NULL WHERE id = ?').bind(now(), user.id).run();
  }
  return user;
}

async function listComments(env, edition, user) {
  const { results } = await env.DB.prepare(
    `SELECT c.id, c.station, c.body, c.created_at, c.user_id, u.name, u.email, a.role FROM comments c JOIN users u ON u.id = c.user_id LEFT JOIN account_access a ON a.user_id=u.id
     WHERE c.edition = ? AND c.hidden = 0 ORDER BY c.created_at ASC LIMIT 2000`
  ).bind(edition).all();
  return results.map((c) => ({ id: c.id, station: c.station, body: c.body, createdAt: c.created_at, name: c.name, role: isAdmin(env,c)?'admin':c.role||'reader', mine: !!user && c.user_id === user.id }));
}

async function listFavorites(env, user) {
  if (!user) return [];
  const { results } = await env.DB.prepare('SELECT edition, station, created_at FROM favorites WHERE user_id = ? ORDER BY created_at DESC').bind(user.id).all();
  return results.map((f) => ({ edition: f.edition, station: f.station, createdAt: f.created_at }));
}

async function deleteUser(env, userId) {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM news_reports WHERE user_id = ?').bind(userId),
    env.DB.prepare('DELETE FROM reports WHERE user_id = ? OR comment_id IN (SELECT id FROM comments WHERE user_id = ?)').bind(userId, userId),
    env.DB.prepare('DELETE FROM comments WHERE user_id = ?').bind(userId),
    env.DB.prepare('DELETE FROM favorites WHERE user_id = ?').bind(userId),
    env.DB.prepare('DELETE FROM notified WHERE user_id = ?').bind(userId),
    env.DB.prepare('DELETE FROM newsletter_consent WHERE user_id = ?').bind(userId),
    env.DB.prepare('DELETE FROM policy_notified WHERE user_id = ?').bind(userId),
    env.DB.prepare('DELETE FROM manual_policy_sent WHERE user_id = ?').bind(userId),
    env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(userId),
    env.DB.prepare('DELETE FROM session_security WHERE user_id = ?').bind(userId),
    env.DB.prepare('DELETE FROM account_mfa WHERE user_id = ?').bind(userId),
    env.DB.prepare('DELETE FROM mfa_recovery WHERE user_id = ?').bind(userId),
    env.DB.prepare('DELETE FROM mfa_attempts WHERE user_id = ?').bind(userId),
    env.DB.prepare('DELETE FROM account_access WHERE user_id = ?').bind(userId),
    env.DB.prepare('DELETE FROM account_access_log WHERE target = ? OR actor = ?').bind(userId,userId),
    env.DB.prepare('DELETE FROM editorial_profiles WHERE user_id = ?').bind(userId),
    env.DB.prepare('DELETE FROM users WHERE id = ?').bind(userId),
  ]);
}

async function startSession(req,env,user) {
  const token=randomToken(),id=await sha256(token),time=now();
  const required=staff(user,isAdmin(env,user));
  const m=await env.DB.prepare('SELECT version FROM account_mfa WHERE user_id=?').bind(user.id).first();
  const pending=required||!!m;
  const duration=pending?FRESH_MS:READER_MS;
  const old=getCookie(req,SESSION_COOKIE),oldId=old?await sha256(old):null;
  await env.DB.batch([
    ...(oldId?[env.DB.prepare('DELETE FROM sessions WHERE id=?').bind(oldId),env.DB.prepare('DELETE FROM session_security WHERE session_id=?').bind(oldId)]:[]),
    env.DB.prepare('INSERT INTO sessions (id,user_id,expires_at) VALUES (?,?,?)').bind(id,user.id,time+duration),
    env.DB.prepare('INSERT INTO session_security (session_id,public_id,user_id,created_at,device) VALUES (?,?,?,?,?)').bind(id,crypto.randomUUID(),user.id,time,deviceLabel(req))
  ]);
  return {pending,cookie:cookie(SESSION_COOKIE,token,Math.floor(duration/1000))};
}
async function securityNotice(env,user,event,device){
  if(!validEmail(user.email))return;
  try{
    // Értesítésenként és naponta is korlátozzuk, ne lehessen a levelezőt elárasztani.
    if(await limited(env,'securitynotice:'+user.id+':'+event,1,3600000)||await limited(env,'securitynotice-day:'+user.id,8,86400000))return;
    const m=securityMailBody(event,{time:now(),device});
    await sendEmail(env,user.email,m.subject,m.text,m.html);
  }catch{console.error('security notice delivery failed');}
}

function publicUser(env, u) {
  return u ? { id: u.id, name: u.name, email: u.email, notify: !!u.email && u.newsletter_accepted_at != null, google: !!u.google_sub, admin: isAdmin(env, u), role: isAdmin(env,u)?'admin':u.role||'reader', canEdit: canEdit(u,isAdmin(env,u)), canModerate: canModerate(u,isAdmin(env,u)) } : null;
}

// Levélküldés: először a Cloudflare (EMAIL kötés, nincs napi korlátja, de a Workers Paid csomag kell hozzá),
// ha az nem megy (nincs előfizetés, nincs beállítva a domain, elfogyott a keret), akkor a Resend.
// Ha a Cloudflare egyszer hibázik, egy óráig nem próbáljuk újra, hogy ne lassítson minden levelet.
let cfMailOffUntil = 0;
const cloudflareMailOn = (env) => !!(env.EMAIL && now() >= cfMailOffUntil);

async function sendEmail(env, to, subject, text, html, headers, { resend = true } = {}) {
  const from = env.MAIL_FROM || 'Hírjárat <noreply@hirjarat.hu>';
  if (cloudflareMailOn(env)) {
    try {
      const m = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(from);
      await env.EMAIL.send({ from: m ? { name: m[1], email: m[2] } : from, to, subject, text, html, ...(headers ? { headers } : {}) });
      return 'cloudflare';
    } catch (e) {
      console.error('cloudflare mail failed, falling back to resend', e && (e.code || e.message));
      // A címzetthez kötött hiba (például letiltott cím) nem jelenti, hogy a Cloudflare-küldés nem működik.
      if (!/RECIPIENT_SUPPRESSED|VALIDATION_ERROR/.test(String(e && e.code))) cfMailOffUntil = now() + 3600000;
    }
  }
  if (!resend || !env.RESEND_API_KEY) throw new Error('no-mail');
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from, to: [to], subject, text, html, ...(headers ? { headers } : {}) }),
  });
  if (!res.ok) throw new Error('mail ' + res.status + ' ' + (await res.text()));
  return 'resend';
}

// A napi levelek kerete. A Resend ingyenesen napi 100 levelet enged, ebből 80 jut az értesítőkre
// (a többi a belépő linkeké). A Cloudflare napi 1000 levelet enged: ebből 900 jut az értesítőkre (MAIL_DAILY_MAX),
// 100 marad a napközbeni belépő linkekre.
function mailBudget(env) {
  return { resend: Number(env.NOTIFY_DAILY_MAX || 80), total: Number(env.MAIL_DAILY_MAX || 900) };
}
const canSend = (env, b) => b.total > 0 && (b.resend > 0 || cloudflareMailOn(env));
async function sendFromBudget(env, b, to, subject, text, html, headers) {
  const via = await sendEmail(env, to, subject, text, html, headers, { resend: b.resend > 0 });
  b.total--;
  if (via === 'resend') b.resend--;
}

const escHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Levélsablonok. Csak táblázat és inline stílus, mert a levelezők többsége mást nem ért.
// A Barlow betűtípus a levelezőkben nem töltődik be, ezért mindenhol van tartalék.
const MAIL = {
  ink: '#16181D', blue: '#005CA5', body: '#3A3E46', muted: '#5A5E66', rule: '#D2CDC3', ground: '#F4F1EA', yellow: '#EDB800',
  lines: ['#E41F18', '#005CA5', '#3F9C2C', '#EDB800'],
  disp: "'Barlow Condensed','Arial Narrow',Arial,sans-serif",
  text: "Barlow,'Helvetica Neue',Arial,sans-serif",
};
const T = 'role="presentation" cellpadding="0" cellspacing="0"';
const mailP = (t, extra = '') => `<p style="margin:0 0 14px;font:16px/1.55 ${MAIL.text};color:${MAIL.body};${extra}">${escHtml(t)}</p>`;
// A Gmail sötét módja a sötét szöveget világosra, a világos hátteret sötétre cseréli, a színeseket meghagyja.
// Ezért nincs sötét gomb és nincs sötét szöveg színes háttéren: a jelvény keretes, a gomb kék.
const mailChip = (t, color = MAIL.yellow) => `<span style="display:inline-block;border:2px solid ${color};color:${MAIL.ink};border-radius:999px;padding:4px 11px;font:700 13px/1 ${MAIL.text}">${escHtml(t)}</span>`;
const mailButton = (b, margin) => `<table ${T} style="margin:${margin}"><tr><td style="background:${MAIL.blue};border-radius:999px"><a href="${escHtml(b.url)}" style="display:inline-block;padding:13px 24px;font:700 16px/1 ${MAIL.text};color:#FFFFFF;text-decoration:none">${escHtml(b.label)}</a></td></tr></table>`;

// Közös keret: krémszínű alap, fehér kártya, felül a négy vonal színcsíkja, alul a lábléc.
function mailFrame(label, inner, pad) {
  const stripe = MAIL.lines.map((c) => `<td style="height:6px;background:${c};font-size:0;line-height:0">&nbsp;</td>`).join('');
  return `<!doctype html><html lang="hu"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;padding:0;background:${MAIL.ground}">
<table ${T} width="100%" style="background:${MAIL.ground}"><tr><td align="center" style="padding:24px 12px">
<table ${T} width="100%" style="max-width:520px;background:#FFFFFF;border:1px solid ${MAIL.rule};border-radius:12px;overflow:hidden">
<tr><td><table ${T} width="100%"><tr>${stripe}</tr></table></td></tr>
<tr><td style="padding:22px 26px 0"><table ${T} width="100%"><tr>
<td><table ${T}><tr><td style="width:22px;height:22px;border:5px solid ${MAIL.ink};border-radius:50%;text-align:center;font:800 14px/22px ${MAIL.disp};color:${MAIL.ink}">H</td>
<td style="padding-left:10px;font:800 24px/1 ${MAIL.disp};color:${MAIL.ink}">Hírjárat</td></tr></table></td>
<td align="right" style="font:13px/1 ${MAIL.text};color:${MAIL.muted}">${escHtml(label)}</td></tr></table></td></tr>
<tr><td style="padding:${pad}">${inner}</td></tr>
<tr><td style="padding:14px 26px 20px;border-top:1px solid #ECE8E0;font:13px/1.5 ${MAIL.text};color:${MAIL.muted}">Hírjárat · a hónap hírei metrótérképen · <a href="https://hirjarat.hu" style="color:${MAIL.muted}">hirjarat.hu</a></td></tr>
</table></td></tr></table></body></html>`;
}

// „Vonalrajz” levél: a tartalom egy metróvonal, minden bekezdés egy megálló, a gomb a végállomás.
function mailRoute({ code, color, title, chip, paragraphs = [], heading, items = [], after = [], button, small }) {
  // Képek nélkül, csak cellákból, mert sokan (a Gmailben is) kikapcsolják a képeket. A bal oldali sáv három oszlop:
  // a középső 6 px-es cella háttere a vonal, ami mindig olyan magas, mint a megálló szövege. A pötty két fél korong
  // a vonal két oldalán, a közepét maga a vonal adja; így semmi sem lóg egymásra (a Gmail a negatív margót eldobja).
  // Az utolsó megállónál a vonal a pötty közepén ér véget, ezért ott rögzített magasságú belső táblázat rajzolja.
  const cell = (w, extra = '') => `width:${w}px;padding:0;font-size:0;line-height:0;${extra}`;
  // Karika: színes perem, fehér belső. A belső fél is két fél ellipszis, a vonal cellájában pedig egy fehér sáv.
  const ring = (d) => (d >= 26 ? 5 : 4);
  const half = (side, d) => {
    const k = ring(d), w = (d - 6) / 2, r = d / 2, di = d - 2 * k, wi = (di - 6) / 2, ri = di / 2;
    // Fél ellipszis (vízszintesen w, függőlegesen r sugárral), a vonallal együtt kerek pöttyöt ad.
    const radius = (a, b) => (side === 'l' ? `${a}px 0 0 ${a}px / ${b}px 0 0 ${b}px` : `0 ${a}px ${a}px 0 / 0 ${b}px ${b}px 0`);
    const pad = side === 'l' ? `${k}px 0 ${k}px ${k}px` : `${k}px ${k}px ${k}px 0`;
    return `<span style="display:inline-block;width:${wi}px;height:${di}px;padding:${pad};background:${color};border-radius:${radius(w, r)}">`
      + `<span style="display:inline-block;width:${wi}px;height:${di}px;background:#FFFFFF;border-radius:${radius(wi, ri)}"></span></span>`;
  };
  const gap = (d, top) => `<div style="height:${top + ring(d)}px;font-size:0;line-height:0"></div>`
    + `<div style="height:${d - 2 * ring(d)}px;background:#FFFFFF;font-size:0;line-height:0"></div>`;
  const gutter = (d, top) => `<td width="12" align="right" style="${cell(12, `vertical-align:top;padding-top:${top}px`)}">${half('l', d)}</td>`
    + `<td width="6" style="${cell(6, `vertical-align:top;background:${color}`)}" bgcolor="${color}">${gap(d, top)}</td>`
    + `<td width="12" align="left" style="${cell(12, `vertical-align:top;padding-top:${top}px`)}">${half('r', d)}</td>`;
  const stop = (content, kind) => {
    if (kind === 'last') {
      // A gomb 42 px magas, a pötty közepe a gomb közepére esik.
      const d = 20, top = 21 - d / 2;
      const inner = `<table ${T}><tr><td style="${cell(12, `height:${top}px`)}" height="${top}"></td>`
        + `<td style="${cell(6, `height:${top}px;background:${color}`)}" bgcolor="${color}" height="${top}"></td><td style="${cell(12)}"></td></tr>`
        + `<tr>${gutter(d, 0)}</tr></table>`;
      return `<tr><td colspan="3" style="padding:0;vertical-align:top">${inner}</td><td style="padding:0 0 0 14px;vertical-align:top">${content}</td></tr>`;
    }
    const first = kind === 'first';
    return `<tr>${gutter(first ? 26 : 20, first ? 0 : 3)}<td style="padding:0 0 16px 14px;vertical-align:top">${content}</td></tr>`;
  };
  let rows = stop(`<p style="margin:0 0 4px;font:700 12px/1 ${MAIL.text};letter-spacing:.16em;text-transform:uppercase;color:${MAIL.muted}">Következő megálló</p>`
    + `<h1 style="margin:0 0 6px;font:800 32px/1.05 ${MAIL.disp};color:${MAIL.ink}">${escHtml(title)}</h1>${chip ? mailChip(chip, color) : ''}`, 'first');
  for (const p of paragraphs) rows += stop(mailP(p, 'margin:0'), 'mid');
  if (items.length) {
    rows += stop((heading ? `<p style="margin:4px 0 8px;font:700 13px/1 ${MAIL.text};letter-spacing:.14em;text-transform:uppercase;color:${MAIL.muted}">${escHtml(heading)}</p>` : '')
      + `<table ${T}>${items.map((i) => `<tr><td style="vertical-align:top;padding:7px 10px 0 0"><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${color}"></span></td><td style="padding:0 0 8px;font:16px/1.55 ${MAIL.text};color:${MAIL.body}">${escHtml(i)}</td></tr>`).join('')}</table>`, 'mid');
  }
  for (const p of after) rows += stop(mailP(p, 'margin:0'), 'mid');
  rows += stop(mailButton(button, '0'), 'last');
  if (small) rows += `<tr><td colspan="3"></td><td style="padding:14px 0 0 14px">${mailP(small, `margin:0;font-size:14px;color:${MAIL.muted}`)}</td></tr>`;
  return mailFrame(`${code} vonal`, `<table ${T} width="100%">${rows}</table>`, '26px 26px 22px');
}

// „Menetjegy” levél a havi térképhez: vonalanként hány megálló van a hónapban.
function mailTicket({ title, chip, paragraphs = [], lines = [], button, small, smallLink }) {
  const list = lines.length ? `<table ${T} width="100%" style="margin:4px 0 18px">${lines.map((l) => {
    const cell = `padding:7px 0;border-bottom:1px solid #ECE8E0`;
    return `<tr><td style="${cell}"><span style="display:inline-block;min-width:22px;text-align:center;border:2px solid ${l.color};color:${MAIL.ink};border-radius:4px;padding:2px 4px;font:800 14px/1 ${MAIL.disp}">${escHtml(l.code)}</span>`
      + `<span style="font:600 15px/1 ${MAIL.text};color:${MAIL.ink};padding-left:8px">${escHtml(l.name)}</span></td>`
      + `<td align="right" style="${cell};font:14px/1 ${MAIL.text};color:${MAIL.muted}">${l.count} megálló</td></tr>`;
  }).join('')}</table>` : '';
  const inner = (chip ? mailChip(chip) : '')
    + `<h1 style="margin:12px 0 14px;font:800 30px/1.05 ${MAIL.disp};color:${MAIL.ink}">${escHtml(title)}</h1>`
    + paragraphs.map((p) => mailP(p)).join('') + list + mailButton(button, '6px 0 18px')
    + (small ? `<p style="margin:0 0 14px;font:14px/1.55 ${MAIL.text};color:${MAIL.muted}">${escHtml(small)}`
      + (smallLink ? ` <a href="${escHtml(smallLink.url)}" style="color:${MAIL.blue};text-decoration:underline">${escHtml(smallLink.label)}</a>` : '') + '</p>' : '');
  return mailFrame('H1 · H2 · H3 · H4', inner, '22px 26px 6px');
}

// Új felhasználó vagy meglévő megkeresése. Google-nél a megerősített e-mail-cím köti össze a két belépési módot.
async function upsertUser(env, { email, googleSub, name }) {
  let u = null;
  if (googleSub) u = await env.DB.prepare('SELECT * FROM users WHERE google_sub = ?').bind(googleSub).first();
  if (!u && email) u = await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();
  if (u) {
    if (googleSub && !u.google_sub) await env.DB.prepare('UPDATE users SET google_sub = ? WHERE id = ?').bind(googleSub, u.id).run();
    return u;
  }
  const id = randomToken(12);
  // A Google-ből érkező név is átmegy a szűrőn; ha nem felel meg, semleges nevet kap.
  const given = cleanName(name);
  const display = given && !checkName(given) ? given : 'Olvasó ' + id.slice(0, 4);
  await env.DB.prepare('INSERT INTO users (id, email, google_sub, name, notify, created_at) VALUES (?, ?, ?, ?, 0, ?)')
    .bind(id, email || null, googleSub || null, display, now()).run();
  return env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first();
}

async function readJson(req) {
  if (!(req.headers.get('content-type') || '').includes('application/json')) return null;
  try { return await req.json(); } catch { return null; }
}

// ---------- útvonalak ----------

async function api(req, env, url) {
  const path = url.pathname;
  const method = req.method;

  // A módosító kéréseket csak a saját oldalunkról fogadjuk el (CSRF ellen). Kivétel a leiratkozás:
  // azt a levelező is küldheti, és ott maga a titkos link a jogosultság.
  if (method !== 'GET' && method !== 'HEAD' && path !== '/api/leiratkozas') {
    const origin = req.headers.get('origin');
    if (origin !== url.origin) return err(403, 'Érvénytelen kérés.');
  }

  await ensureSchema(env);
  if (path === '/api/article-reads' && method === 'POST') {
    const status = await recordArticleRead(env, await readJson(req), loadMaps);
    if (status === 400) return err(400, 'Hiányzó hír.');
    if (status === 404) return err(404, 'A hír nem található.');
    return json({ ok: true });
  }
  if (path === '/api/news-followups' && method === 'GET') {
    const edition = url.searchParams.get('edition');
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(edition || '')) return err(400, 'Hiányzó kiadás.');
    const catalog = await publishedNewsCatalog(env);
    const links = Object.create(null);
    const connected = catalog.filter((entry) => entry.prev);
    for (const entry of catalog) {
      if (entry.edition !== edition || entry.individual) continue;
      if (!entry.prev && !connected.some(({ prev }) => prev.ed === edition && prev.sid === entry.station)) continue;
      const timeline = storyTimeline(catalog, edition, entry.station);
      const article = entry.article || timeline.find((item) => item.article)?.article;
      if (timeline.length && article) {
        links[entry.station] = article + '#hj-timeline-title';
      }
    }
    return json({ links });
  }
  const ip = req.headers.get('cf-connecting-ip') || 'ismeretlen';

  // --- belépés e-maillel: egyszer használható link ---
  if (path === '/api/auth/email' && method === 'POST') {
    const body = await readJson(req);
    const email = String(body && body.email || '').trim().toLowerCase();
    if (!validEmail(email)) return err(400, 'Ez nem tűnik érvényes e-mail-címnek.');
    // Napi korlát is kell: a levélküldő naponta 100 levelet enged, és egy gépről se lehessen ezt elhasználni.
    if (await limited(env, 'mail:' + email, 3, 15 * 60000) || await limited(env, 'mailip:' + ip, 10, 60 * 60000)
      || await limited(env, 'mailipday:' + ip, 20, 24 * 60 * 60000))
      return err(429, 'Túl sok próbálkozás. Várj egy kicsit, és próbáld újra.');
    const token = randomToken();
    await env.DB.prepare('INSERT INTO login_tokens (id, email, expires_at) VALUES (?, ?, ?)')
      .bind(await sha256(token), email, now() + LOGIN_LINK_MINUTES * 60000).run();
    // A link címe fix (SITE_URL), nem a kérés Host fejlécéből jön. A kulcs a # után van: azt a böngésző nem
    // küldi el a szervernek, és a belépéshez még egy gombnyomás kell, így a levelezők linkellenőrzője nem lépteti be magát.
    const link = `${env.SITE_URL || url.origin}/belepes.html#belepo=${token}`;
    try {
      const m = loginMailBody(link);
      await sendEmail(env, email, m.subject, m.text, m.html);
    } catch (e) {
      console.error('login mail failed', e && e.message);
      return err(503, 'Most nem tudunk e-mailt küldeni. Próbáld újra később, vagy lépj be Google-lel.');
    }
    return json({ ok: true });
  }

  if (path === '/api/auth/email/verify' && method === 'POST') {
    const body = await readJson(req);
    const token = String(body && body.token || '');
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return err(400, 'Hiányzó vagy hibás belépő link.');
    if (await limited(env, 'verifyip:' + ip, 60, 60000)) return err(429, 'Túl sok próbálkozás. Próbáld újra később.');
    const id = await sha256(token);
    // Atomi felhasználás: párhuzamos kérés sem válthatja be kétszer ugyanazt a linket.
    const row = await env.DB.prepare('DELETE FROM login_tokens WHERE id = ? AND expires_at > ? RETURNING email').bind(id, now()).first();
    await env.DB.prepare('DELETE FROM login_tokens WHERE expires_at <= ?').bind(now()).run();
    if (!row) return err(410, 'Ez a belépő link lejárt vagy már felhasználták. Kérj egy újat.');
    const user = await accessUser(env, await upsertUser(env, { email: row.email }));
    if (isBlocked(user) && !isAdmin(env,user)) return err(403, blockedMessage(user));
    const session=await startSession(req,env,user);
    return json({ ok: true, securityRequired:session.pending }, 200, { 'set-cookie':session.cookie });
  }

  // --- belépés Google-lel ---
  if (path === '/api/auth/google' && method === 'GET') {
    if (!env.GOOGLE_CLIENT_ID) return redirect('/belepes.html?hiba=google');
    const state = randomToken(32);
    const verifier = randomToken(32);
    const q = new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      redirect_uri: `${url.origin}/api/auth/google/callback`,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      code_challenge: await sha256(verifier),
      code_challenge_method: 'S256',
      prompt: 'select_account',
    });
    return redirect('https://accounts.google.com/o/oauth2/v2/auth?' + q, { 'set-cookie': cookie('hj_state', state + '.' + verifier, 600) });
  }

  if (path === '/api/auth/google/callback' && method === 'GET') {
    const state = url.searchParams.get('state');
    const code = url.searchParams.get('code');
    const clear = cookie('hj_state', '', 0);
    const [expectedState, verifier] = (getCookie(req, 'hj_state') || '').split('.');
    if (!code || !state || state !== expectedState || !/^[A-Za-z0-9_-]{43}$/.test(verifier || '')) return redirect('/belepes.html?hiba=google', { 'set-cookie': clear });
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code, code_verifier: verifier, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET,
        redirect_uri: `${url.origin}/api/auth/google/callback`, grant_type: 'authorization_code',
      }),
    });
    if (!tokenRes.ok) return redirect('/belepes.html?hiba=google', { 'set-cookie': clear });
    const tokens = await tokenRes.json();
    const infoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: { authorization: `Bearer ${tokens.access_token}` } });
    if (!infoRes.ok) return redirect('/belepes.html?hiba=google', { 'set-cookie': clear });
    const info = await infoRes.json();
    const email = info.email_verified === true && validEmail(info.email) ? info.email.toLowerCase() : null;
    if (typeof info.sub !== 'string' || !info.sub || !email) return redirect('/belepes.html?hiba=google', { 'set-cookie': clear });
    const user = await accessUser(env, await upsertUser(env, { email, googleSub: String(info.sub), name: info.given_name || info.name }));
    if (isBlocked(user) && !isAdmin(env,user)) return redirect('/belepes.html?hiba=tiltott', { 'set-cookie': clear });
    const session=await startSession(req,env,user);
    const headers = new Headers({ location: session.pending?'/biztonsag.html':'/fiok.html', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff', 'strict-transport-security': 'max-age=31536000' });
    headers.append('set-cookie', clear);
    headers.append('set-cookie', session.cookie);
    return new Response(null, { status: 302, headers });
  }

  if (path === '/api/auth/logout' && method === 'POST') {
    const token = getCookie(req, SESSION_COOKIE);
    if(token){const id=await sha256(token);await env.DB.batch([env.DB.prepare('DELETE FROM sessions WHERE id=?').bind(id),env.DB.prepare('DELETE FROM session_security WHERE session_id=?').bind(id)]);}
    return json({ ok: true }, 200, { 'set-cookie': cookie(SESSION_COOKIE, '', 0) });
  }

  if(path==='/api/auth/security'||path.startsWith('/api/auth/security/')){
    const u=await sessionContext(req,env);
    return securityApi(req,env,path,u,{json,err,readJson,required:staff(u,isAdmin(env,u)),setCookie:(seconds,token)=>cookie(SESSION_COOKIE,token||'',seconds),mint:async()=>{const token=randomToken();return {token,id:await sha256(token)}},notice:(user,event)=>securityNotice(env,user,event,deviceLabel(req))});
  }

  // --- leiratkozás az értesítőről, belépés nélkül ---
  // Csak POST-ra iratkozik le, mert a levelezők víruskeresői a linkeket GET-tel előre megnyitják.
  if (path === '/api/leiratkozas') {
    const t = url.searchParams.get('t') || '';
    if (method === 'GET') return redirect(`/leiratkozas?t=${encodeURIComponent(t)}`);
    if (method !== 'POST') return err(405, 'Nem támogatott kérés.');
    if (!/^[A-Za-z0-9_-]{20,64}$/.test(t)) return err(400, 'Ez a leiratkozó link nem érvényes.');
    const target = await env.DB.prepare('SELECT id FROM users WHERE unsub = ?').bind(t).first();
    if (!target) return err(404, 'Ez a leiratkozó link nem érvényes, vagy a fiókot már töröltük.');
    await env.DB.batch([
      env.DB.prepare('DELETE FROM newsletter_consent WHERE user_id = ?').bind(target.id),
      env.DB.prepare('UPDATE users SET notify = 0 WHERE id = ?').bind(target.id),
    ]);
    return json({ ok: true });
  }

  const user = await currentUser(req, env);

  if (path === '/api/team' || path.startsWith('/api/team/') || path === '/api/me/editorial-profile') return teamApi(req,env,path,user,{json,err,readJson});
  if (path === '/api/admin/accounts' || path.startsWith('/api/admin/accounts/')) return accessApi(req,env,url,user,{isAdmin,json,err,readJson});

  // --- saját fiók ---
  if (path === '/api/me' && method === 'GET') return json({ user: publicUser(env, user) });

  if (path === '/api/me' && method === 'PATCH') {
    if (!user) return err(401, 'Ehhez be kell lépned.');
    const body = await readJson(req) || {};
    const name = body.name !== undefined ? cleanName(body.name) : user.name;
    if (!name) return err(400, 'Adj meg egy nevet.');
    if (name !== user.name) {
      const bad = checkName(name, { admin: isAdmin(env, user) });
      if (bad) return err(400, bad);
    }
    // A régi kliens notify mezője nem adhat hozzájárulást; a névmentés külön művelet.
    await env.DB.prepare('UPDATE users SET name = ? WHERE id = ?').bind(name, user.id).run();
    return json({ user: publicUser(env, { ...user, name }) });
  }

  // Külön, kifejezett feliratkozási művelet. A régi notify érték nem bizonyíték.
  if (path === '/api/me/newsletter' && method === 'POST') {
    if (!user) return err(401, 'Ehhez be kell lépned.');
    const body = await readJson(req);
    if (!body || typeof body.subscribe !== 'boolean') return err(400, 'Érvénytelen választás.');
    if (body.subscribe) {
      if (!user.email) return err(400, 'A feliratkozáshoz e-mail-cím szükséges.');
      if (body.version !== NEWSLETTER_CONSENT_VERSION) return err(400, 'Frissítsd az oldalt, és olvasd el a feliratkozás feltételeit.');
      await env.DB.batch([
        env.DB.prepare('INSERT OR IGNORE INTO newsletter_consent (user_id, accepted_at, version) SELECT id, ?, ? FROM users WHERE id = ? AND email IS NOT NULL').bind(now(), NEWSLETTER_CONSENT_VERSION, user.id),
        env.DB.prepare('UPDATE users SET notify = 1 WHERE id = ? AND EXISTS (SELECT 1 FROM newsletter_consent WHERE user_id = ?)').bind(user.id, user.id),
      ]);
    } else {
      await env.DB.batch([
        env.DB.prepare('DELETE FROM newsletter_consent WHERE user_id = ?').bind(user.id),
        env.DB.prepare('UPDATE users SET notify = 0 WHERE id = ?').bind(user.id),
      ]);
    }
    const consent = await env.DB.prepare('SELECT accepted_at FROM newsletter_consent WHERE user_id = ?').bind(user.id).first();
    return json({ subscribed: !!consent });
  }

  if (path === '/api/me' && method === 'DELETE') {
    if (!user) return err(401, 'Ehhez be kell lépned.');
    await deleteUser(env, user.id);
    return json({ ok: true }, 200, { 'set-cookie': cookie(SESSION_COOKIE, '', 0) });
  }

  // --- kommentek ---
  if (path === '/api/comments' && method === 'GET') {
    const edition = url.searchParams.get('edition');
    if (!validKey(edition)) return err(400, 'Hiányzó kiadás.');
    return json({ comments: await listComments(env, edition, user) });
  }

  if (path === '/api/comments' && method === 'POST') {
    if (!user) return err(401, 'A hozzászóláshoz be kell lépned.');
    const body = await readJson(req) || {};
    const text = String(body.body || '').trim();
    if (!validKey(body.edition) || !validKey(body.station)) return err(400, 'Hiányzó megálló.');
    if (!text) return err(400, 'Üres a hozzászólás.');
    if (text.length > COMMENT_MAX) return err(400, `Legfeljebb ${COMMENT_MAX} karakter lehet.`);
    if (await limited(env, 'comment:' + user.id, 10, 60 * 60000)) return err(429, 'Most túl sokat írtál. Próbáld újra egy kicsit később.');
    // A szűrőn fennakadt hozzászólás rejtve mentődik, és a szerkesztő dönt róla a Moderálás oldalon.
    const approval = await env.DB.prepare("SELECT value FROM settings WHERE key='comments_preapprove'").first();
    const flagged = isAdmin(env, user) ? '' : checkComment(text) || (approval?.value === '1' ? 'Előzetes jóváhagyás' : '');
    const r = await env.DB.prepare('INSERT INTO comments (edition, station, user_id, body, hidden, flagged, created_at) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id, created_at')
      .bind(body.edition, body.station, user.id, text, flagged ? 1 : 0, flagged || null, now()).first();
    if (flagged) return json({ pending: true, message: 'Köszönjük! A hozzászólásod a szerkesztő jóváhagyása után jelenik meg.' }, 202);
    return json({ comment: { id: r.id, station: body.station, body: text, createdAt: r.created_at, name: user.name, role: isAdmin(env,user)?'admin':user.role||'reader', mine: true } }, 201);
  }

  let m = path.match(/^\/api\/comments\/(\d+)$/);
  if (m && method === 'DELETE') {
    if (!user) return err(401, 'Ehhez be kell lépned.');
    const c = await env.DB.prepare('SELECT * FROM comments WHERE id = ?').bind(+m[1]).first();
    if (!c) return err(404, 'Nincs ilyen hozzászólás.');
    if (c.user_id !== user.id && !canModerate(user,isAdmin(env,user))) return err(403, 'Ezt nem törölheted.');
    await env.DB.batch([
      env.DB.prepare('DELETE FROM reports WHERE comment_id = ?').bind(c.id),
      env.DB.prepare('DELETE FROM comments WHERE id = ?').bind(c.id),
    ]);
    return json({ ok: true });
  }

  m = path.match(/^\/api\/comments\/(\d+)\/report$/);
  if (m && method === 'POST') {
    if (!user) return err(401, 'A jelzéshez be kell lépned.');
    const c = await env.DB.prepare('SELECT id FROM comments WHERE id = ? AND hidden = 0').bind(+m[1]).first();
    if (!c) return err(404, 'Nincs ilyen hozzászólás.');
    if (await limited(env, 'report:' + user.id, 30, 60 * 60000)) return err(429, 'Most túl sokat jeleztél. Próbáld újra egy kicsit később.');
    await env.DB.prepare('INSERT OR IGNORE INTO reports (comment_id, user_id, created_at) VALUES (?, ?, ?)').bind(+m[1], user.id, now()).run();
    return json({ ok: true });
  }

  // --- mentett megállók ---
  if (path === '/api/favorites' && method === 'GET') {
    return json({ favorites: await listFavorites(env, user) });
  }

  if (path === '/api/favorites' && (method === 'POST' || method === 'DELETE')) {
    if (!user) return err(401, 'A mentéshez be kell lépned.');
    const body = await readJson(req) || {};
    if (!validKey(body.edition) || !validKey(body.station)) return err(400, 'Hiányzó megálló.');
    if (method === 'POST') {
      const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM favorites WHERE user_id = ?').bind(user.id).first();
      if (n.n >= FAVORITES_MAX) return err(400, `Legfeljebb ${FAVORITES_MAX} megállót menthetsz. Törölj néhányat a Fiókom oldalon.`);
      await env.DB.prepare('INSERT OR IGNORE INTO favorites (user_id, edition, station, created_at) VALUES (?, ?, ?, ?)').bind(user.id, body.edition, body.station, now()).run();
    } else {
      await env.DB.prepare('DELETE FROM favorites WHERE user_id = ? AND edition = ? AND station = ?').bind(user.id, body.edition, body.station).run();
    }
    return json({ ok: true });
  }

  // --- moderálás ---
  if (path === '/api/news-reports' && method === 'POST') {
    if (!user) return err(401, 'A jelzéshez lépj be.');
    const body = await readJson(req) || {};
    if (!validKey(body.edition) || !validKey(body.station) || typeof body.body !== 'string' || !body.body.trim() || body.body.length > 1000)
      return err(400, 'Adj meg egy megállót és legfeljebb 1000 karakteres jelzést.');
    if (await limited(env, 'news-report:' + user.id, 10, 60 * 60000)) return err(429, 'Most túl sok jelzést küldtél. Próbáld újra később.');
    const maps = await loadMaps(env, false);
    const edition = maps.editions[body.edition];
    if (!edition || !edition.stations.some(s => s.id === body.station && !s.draft)) return err(404, 'Ez a megálló nem érhető el.');
    await env.DB.prepare('INSERT INTO news_reports (edition, station, user_id, body, created_at) VALUES (?, ?, ?, ?, ?)')
      .bind(body.edition, body.station, user.id, body.body.trim(), now()).run();
    return json({ ok: true });
  }
  if (path === '/api/admin/news-reports' && method === 'GET') {
    if (!(canEdit(user,isAdmin(env,user)) || canModerate(user,isAdmin(env,user)))) return err(403, 'Nincs jogosultságod.');
    const { results } = await env.DB.prepare('SELECT id, edition, station, body, created_at FROM news_reports WHERE resolved = 0 ORDER BY created_at DESC LIMIT 200').all();
    return json({ reports: results });
  }
  if (path === '/api/admin/news-reports' && method === 'PATCH') {
    if (!(canEdit(user,isAdmin(env,user)) || canModerate(user,isAdmin(env,user)))) return err(403, 'Nincs jogosultságod.');
    const body = await readJson(req) || {};
    if (!Number.isSafeInteger(body.id) || body.id < 1) return err(400, 'Hibás jelzés.');
    await env.DB.prepare('UPDATE news_reports SET resolved = 1 WHERE id = ?').bind(body.id).run();
    return json({ ok: true });
  }
  if (path === '/api/admin/comments' && method === 'GET') {
    if (!canModerate(user,isAdmin(env,user))) return err(403, 'Nincs jogosultságod.');
    const { results } = await env.DB.prepare(
      `SELECT c.id, c.edition, c.station, c.body, c.hidden, c.flagged, c.created_at, c.user_id, u.name, u.email,
        (SELECT COUNT(*) FROM reports r WHERE r.comment_id = c.id) AS reports
       FROM comments c JOIN users u ON u.id = c.user_id
       ORDER BY (c.flagged IS NOT NULL) DESC, reports DESC, c.created_at DESC LIMIT 200`
    ).all();
    return json({ comments: results.map((c) => ({ id: c.id, edition: c.edition, station: c.station, body: c.body, hidden: !!c.hidden, flagged: c.flagged || '', createdAt: c.created_at, name: c.name, userId: c.user_id, email: isAdmin(env,user)?c.email:null, reports: c.reports })) });
  }

  m = path.match(/^\/api\/admin\/comments\/(\d+)$/);
  if (m && method === 'PATCH') {
    if (!canModerate(user,isAdmin(env,user))) return err(403, 'Nincs jogosultságod.');
    const body = await readJson(req) || {};
    if(typeof body.hidden!=='boolean') return err(400,'Hibás állapot.');
    await env.DB.batch([
      // A szerkesztő döntése után a szűrő jelzése lekerül.
      env.DB.prepare('UPDATE comments SET hidden = ?, flagged = NULL WHERE id = ?').bind(body.hidden ? 1 : 0, +m[1]),
      env.DB.prepare('DELETE FROM reports WHERE comment_id = ?').bind(+m[1]),
    ]);
    return json({ ok: true });
  }

  if (path === '/api/admin/news-catalog' && method === 'GET') {
    if (!canEdit(user,isAdmin(env,user))) return err(403, 'Nincs jogosultságod.');
    const news = (await publishedNewsCatalog(env)).map(({ edition, station, title, date, individual }) =>
      ({ edition, station, title, date, individual }));
    return json({ news });
  }

  if (path === '/api/admin/article-read-report' && method === 'GET') {
    if (!canEdit(user,isAdmin(env,user))) return err(403, 'Nincs jogosultságod.');
    const days = url.searchParams.get('nap') || '7';
    if (!['7', '30'].includes(days)) return err(400, 'Válassz 7 vagy 30 napot.');
    const [catalog, report] = await Promise.all([publishedNewsCatalog(env), recentArticleReads(env, Number(days))]);
    const articles = new Map(catalog.map((entry) => [newsKey(entry.edition, entry.station), entry]));
    const rows = report.totals.flatMap(({ edition, station, reads }) => {
      const entry = articles.get(newsKey(edition, station));
      return entry ? [{ title: entry.title, url: entry.article || entry.url, individual: entry.individual, reads }] : [];
    }).sort((a, b) => b.reads - a.reads || a.title.localeCompare(b.title, 'hu'));
    return json({ start: report.start, end: report.end, reads: rows.reduce((sum, row) => sum + row.reads, 0), rows: rows.slice(0, 30) });
  }

  if (path === '/api/admin/article-reads' && method === 'GET') {
    if (!canEdit(user,isAdmin(env,user))) return err(403, 'Nincs jogosultságod.');
    const reads = await mapArticleReads(env, url.searchParams.get('edition'), loadMaps);
    return reads ? json({ reads }) : err(400, 'Hiányzó kiadás.');
  }

  const instagramMatch=path.match(/^\/api\/admin\/individual-news\/([a-f0-9-]{36})\/instagram$/);
  if(instagramMatch&&method==='GET')return articleInstagramResponse(env,instagramMatch[1],{
    allowed:canEdit(user,isAdmin(env,user)),origin:(env.SITE_URL||url.origin).replace(/\/$/,''),headers:PAGE_HEADERS,
    loadPublic:async()=>({maps:await loadMaps(env,false),publication:await loadNewsPublication(env)})
  });
  const previewMatch=path.match(/^\/api\/admin\/individual-news\/([a-f0-9-]{36})\/preview$/);
  if(previewMatch&&method==='GET')return articlePreviewResponse(env,previewMatch[1],{
    allowed:canEdit(user,isAdmin(env,user)),origin:(env.SITE_URL||url.origin).replace(/\/$/,''),headers:PAGE_HEADERS,
    loadPublic:async()=>({maps:await loadMaps(env,false),publication:await loadNewsPublication(env)})
  });
  if (path === '/api/individual-news' || path.startsWith('/api/news-image/') || path === '/api/admin/individual-news' || path.startsWith('/api/admin/individual-news/')) {
    return individualApi(req, env, path, { json, err, readJson, admin: canEdit(user,isAdmin(env,user)) });
  }

  // --- havi térképek (a weboldal-szerkesztőből) ---
  if (path === '/api/admin/editor' || path.startsWith('/api/admin/editor/')) {
    if (!canEdit(user,isAdmin(env,user))) return err(403, 'Nincs jogosultságod.');
    return editorApi(req, env, path, { json, err, readJson, loadMaps, cleanEdition });
  }
  if (path === '/api/terkep' && method === 'GET') {
    return json(await loadMaps(env, false), 200, { 'cache-control': 'no-cache' });
  }
  if (path === '/api/admin/editions' && method === 'GET') {
    if (!canEdit(user,isAdmin(env,user))) return err(403, 'Nincs jogosultságod.');
    const { results } = await env.DB.prepare('SELECT id, published, updated_at FROM editions').all();
    const maps = await loadMaps(env, true);
    const state = {};
    results.forEach((r) => { state[r.id] = { published: !!r.published, updatedAt: r.updated_at }; });
    return json({ editions: maps.editions, state });
  }
  m = path.match(/^\/api\/admin\/editions\/(\d{4}-\d{2})$/);
  if (m && (method === 'PUT' || method === 'DELETE')) {
    if (!canEdit(user,isAdmin(env,user))) return err(403, 'Nincs jogosultságod.');
    if (method === 'DELETE') {
      await env.DB.prepare('DELETE FROM editions WHERE id = ?').bind(m[1]).run();
      return json({ ok: true });
    }
    const body = await readJson(req) || {};
    const ed = cleanEdition(body.data, m[1]);
    if (!ed) return err(400, 'Hibás térképadat.');
    const text = JSON.stringify(ed);
    if (text.length > 300000) return err(413, 'Túl nagy a térkép (képek nélkül legfeljebb 300 KB).');
    const published = body.published === undefined ? null : (body.published ? 1 : 0);
    await env.DB.prepare(
      `INSERT INTO editions (id, data, published, updated_at) VALUES (?, ?, COALESCE(?, 0), ?)
       ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at,
       published = COALESCE(?, editions.published)`
    ).bind(m[1], text, published, now(), published).run();
    return json({ ok: true });
  }

  if (path === '/api/admin/testmail' && method === 'POST') {
    if (!isAdmin(env, user)) return err(403, 'Nincs jogosultságod.');
    const body = await readJson(req) || {};
    // Alapból a saját címére megy, de megadhat másikat is (például egy másik postafiókot a kipróbáláshoz).
    const to = String(body.to || user.email || '').trim().toLowerCase();
    if (!validEmail(to)) return err(400, 'Adj meg egy érvényes e-mail-címet.');
    if (await limited(env, 'testmail:' + user.id, 20, 60 * 60000)) return err(429, 'Túl sok tesztlevél. Várj egy kicsit.');
    try {
      const problem = await testMail(env, user, String(body.kind || ''), to);
      if (problem) return err(400, problem);
    } catch (e) {
      console.error('test mail failed', e && e.message);
      return err(503, 'Most nem sikerült elküldeni. Próbáld újra később.');
    }
    return json({ ok: true, to });
  }

  if (path === '/api/admin/manual-policy-mail' && (method === 'GET' || method === 'POST')) {
    if (!isAdmin(env, user)) return err(403, 'Nincs jogosultságod.');
    return manualMailApi(req, env, {json,err,readJson,render: (m) => manualPolicyMailBody(env,m),sendTest: async (m) => {
      if (!validEmail(user.email)) return 'A saját fiókodnak nincs érvényes e-mail-címe.';
      if (await limited(env, 'testmail:' + user.id, 20, 60 * 60000)) return 'Túl sok tesztlevél. Várj egy kicsit.';
      try { await sendEmail(env,user.email,'[Teszt] '+m.subject,m.text,m.html); }
      catch(e) { console.error('manual privacy test failed',e&&e.message); return 'Most nem sikerült elküldeni a tesztlevelet.'; }
      return null;
    }});
  }

  if (path === '/api/admin/privacy-incidents' || path.startsWith('/api/admin/privacy-incidents/')) {
    return incidentApi(req, env, path, {json, err, readJson, admin:isAdmin(env,user)});
  }

  if (path === '/api/admin/policy-review' && (method === 'GET' || method === 'POST')) {
    if (!isAdmin(env, user)) return err(403, 'Nincs jogosultságod.');
    if (method === 'POST') {
      const body = await readJson(req);
      if (!body || body.reviewed !== true) return err(400, 'Erősítsd meg a felülvizsgálat elvégzését.');
      await env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('policy_reviewed_at', ?)").bind(String(now())).run();
    }
    const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'policy_reviewed_at'").first();
    const reviewedAt = row ? Number(row.value) : Date.UTC(2026, 11, 3);
    return json({ reviewedAt, nextReviewAt: reviewedAt + 90 * 86400000, due: now() >= reviewedAt + 90 * 86400000 });
  }

  if (path === '/api/admin/policy' && (method === 'GET' || method === 'POST')) {
    if (!isAdmin(env, user)) return err(403, 'Nincs jogosultságod.');
    const p = await syncPolicy(env);
    if (!p || !p.since) return json({ pending: null });
    if (method === 'POST') {
      const body = await readJson(req) || {};
      if (body.version !== p.version) return err(409, 'Közben változott a leírás. Töltsd újra az oldalt.');
      if (body.skip) {
        // Apró javításnál nem kell levél: a doboz eltűnik, a következő változásnál újra megjelenik.
        if (p.approved) return err(409, 'A levelet már jóváhagytad.');
        await env.DB.prepare("DELETE FROM settings WHERE key IN ('policy_since', 'policy_mail')").run();
        return json({ pending: null });
      }
      if (body.mail) {
        // Jóváhagyás után már nem írjuk át: lehet, hogy néhányan megkapták.
        if (p.approved) return err(409, 'A levelet már jóváhagytad, a szövege nem módosítható.');
        if (body.mail === 'alap') await env.DB.prepare("DELETE FROM settings WHERE key = 'policy_mail'").run();
        else await env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('policy_mail', ?)")
          .bind(JSON.stringify({ version: p.version, ...cleanPolicyMail(body.mail) })).run();
      } else {
        await env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('policy_approved', ?)").bind(p.version).run();
        p.approved = true;
      }
    }
    const mail = await policyMail(env, p);
    const preview = policyMailBody(env, mail);
    const total = await env.DB.prepare('SELECT COUNT(*) AS n FROM users WHERE email IS NOT NULL AND created_at < ?').bind(p.since).first();
    const sent = await env.DB.prepare('SELECT COUNT(*) AS n FROM policy_notified WHERE version = ?').bind(p.version).first();
    return json({ pending: {
      version: p.version, effective: String(p.change.hatalyos || ''),
      items: (Array.isArray(p.change.valtozasok) ? p.change.valtozasok : []).map(String),
      approved: p.approved, recipients: total.n, sent: sent.n,
      mail: { subject: mail.subject, title: mail.title, intro: mail.intro, items: mail.items, outro: mail.outro, edited: mail.edited },
      preview: preview.html,
    } });
  }

  return err(404, 'Nincs ilyen végpont.');
}

// ---------- havi térképek ----------

// A tárolóban lévő adatok/terkep.json és a szerkesztőben mentett hónapok együtt; azonos hónapnál a szerkesztőé nyer.
// A nyilvános oldal csak a közzétett hónapokat látja, a szerkesztő a piszkozatokat is.
async function publicNewsMaps(env) {
  if (env.DB) await ensureSchema(env);
  const [maps, news] = await Promise.all([loadMaps(env, false), listIndividual(env)]);
  return addIndividualToSeo(maps, new Map(), news);
}

async function publishedNewsCatalog(env) {
  return newsCatalog(await publicNewsMaps(env));
}

async function loadMaps(env, withDrafts) {
  let base = { editions: {} };
  try {
    const res = await env.ASSETS.fetch('https://hirjarat.hu/adatok/terkep.json');
    if (res.ok) base = await res.json();
  } catch {}
  const editions = { ...(base.editions || {}) };
  if (env.DB) {
    await ensureSchema(env);
    // Ha egy hónap a szerkesztőben van, de nincs közzétéve, a nyilvános oldalon a tárolóbeli változata sem látszik.
    const { results } = await env.DB.prepare('SELECT id, data, published FROM editions').all();
    for (const r of results) {
      if (!withDrafts && !r.published) { delete editions[r.id]; continue; }
      try { editions[r.id] = JSON.parse(r.data); } catch {}
    }
  }
  return { app: 'hirjarat', v: 1, editions };
}

// Csak a térképhez szükséges, ismert alakú adatot tároljuk el.
function cleanEdition(ed, id) {
  if (!ed || typeof ed !== 'object' || !Array.isArray(ed.lines) || !Array.isArray(ed.stations)) return null;
  if (ed.lines.length > 12 || ed.stations.length > 80) return null;
  const out = { ...ed, id };
  delete out.images;
  return out;
}

// ---------- értesítő az új havi térképről ----------

// Az adatkezelési tájékoztató változásáról minden fióknak szólunk (ez nem hírlevél, ezért nem függ az
// értesítő beállításától). A változást a public/adatok/adatvedelem-valtozas.json írja le; ha abban
// új verzió jelenik meg, és a szerkesztő jóváhagyta, a fiókok a napi keretből kapják meg a levelet.
// Beolvassa a változásleírást, és ha új verzió jelent meg, megjegyzi, mikortól érvényes.
async function syncPolicy(env) {
  await ensureSchema(env);
  const res = await env.ASSETS.fetch('https://hirjarat.hu/adatok/adatvedelem-valtozas.json');
  if (!res.ok) return null;
  const change = await res.json();
  // A revizio és a dokumentumLenyomat nem indít új levelet.
  const version = String(change.verzio || '');
  if (!version) return null;
  const items = (Array.isArray(change.valtozasok) ? change.valtozasok : []).map(String);
  const setting = (key) => env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind(key).first();
  const row = await setting('policy_version');
  // Az első futáskor meglévő fiókoknál is létrehozunk jóváhagyásra váró értesítést.
  if (!row) {
    await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('policy_version', ?)").bind(version),
      env.DB.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('policy_since', ?)").bind(String(Date.now())),
    ]);
    // Az első futáskor is mentjük a pontokat, hogy következő verziónál átvihetők legyenek.
  }
  const readList = async (key) => { try { return JSON.parse((await setting(key) || {}).value || '[]'); } catch { return []; } };
  let carry = await readList('policy_carry');
  if (row && row.value !== version) {
    // Ha az előző változásról még nem ment levél (nem hagyták jóvá, és azt sem mondták, hogy nem kell),
    // a pontjai átkerülnek az újba, így az egymás utáni változásokról egyetlen levél megy ki.
    const prevSince = await setting('policy_since');
    const prevApproved = await setting('policy_approved');
    carry = prevSince && !(prevApproved && prevApproved.value === row.value) ? [...carry, ...await readList('policy_items')] : [];
    // Aki ezután regisztrál, már az új szöveget látja, neki nem kell levél.
    await env.DB.batch([
      env.DB.prepare("UPDATE settings SET value = ? WHERE key = 'policy_version'").bind(version),
      env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('policy_since', ?)").bind(String(Date.now())),
      env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('policy_carry', ?)").bind(JSON.stringify(carry)),
      env.DB.prepare('DELETE FROM policy_notified WHERE version != ?').bind(version),
    ]);
  }
  // A mostani változat pontjait megjegyezzük, hogy egy következő változásnál át lehessen vinni őket.
  if (JSON.stringify(await readList('policy_items')) !== JSON.stringify(items))
    await env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('policy_items', ?)").bind(JSON.stringify(items)).run();
  // A levélben és a Moderálás oldalon az összegyűlt pontok látszanak.
  const pending = [...carry, ...items].filter((t, i, a) => a.indexOf(t) === i);
  const since = await setting('policy_since');
  const approved = await setting('policy_approved');
  return { change: { ...change, valtozasok: pending }, version, since: since ? Number(since.value) : null, approved: !!approved && approved.value === version };
}

// A levél szövege: amit a szerkesztő a Moderálás oldalon átírt, különben az alapszöveg.
// A mentett szöveg csak ahhoz a tájékoztató-változathoz tartozik, amelyikhez írták.
const POLICY_MAIL_LIMITS = { subject: 150, title: 150, intro: 1000, outro: 1000, item: 1000, items: 10 };
function defaultPolicyMail(change) {
  const effective = String(change.hatalyos || '');
  return {
    subject: 'Változik a Hírjárat adatkezelési tájékoztatója',
    title: 'Változik az adatkezelési tájékoztató',
    intro: 'Módosítottuk az adatkezelési tájékoztatónkat.' + (effective ? ` Az új szöveg hatályos: ${effective}` : ''),
    items: (Array.isArray(change.valtozasok) ? change.valtozasok : []).map(String),
    outro: 'Ha nem értesz egyet a változással, a fiókodat a Fiókom oldalon bármikor törölheted. Kérdés esetén írj a support@hirjarat.hu címre.',
  };
}
async function policyMail(env, p) {
  const base = { ...defaultPolicyMail(p.change), effective: String(p.change.hatalyos || '') };
  const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'policy_mail'").first();
  let saved = null;
  try { saved = row && JSON.parse(row.value); } catch { saved = null; }
  if (!saved || saved.version !== p.version) return { ...base, edited: false };
  return { ...base, ...cleanPolicyMail(saved), edited: true };
}
// Csak ismert mezők, levágva és hosszkorláttal; üres mezőnél az alapszöveg marad.
function cleanPolicyMail(m) {
  const out = {};
  for (const k of ['subject', 'title', 'intro', 'outro']) {
    const v = typeof m[k] === 'string' ? m[k].trim().slice(0, POLICY_MAIL_LIMITS[k]) : '';
    if (v) out[k] = v;
  }
  if (Array.isArray(m.items)) {
    const items = m.items.map((i) => String(i).trim().slice(0, POLICY_MAIL_LIMITS.item)).filter(Boolean).slice(0, POLICY_MAIL_LIMITS.items);
    if (items.length) out.items = items;
  }
  return out;
}
function policyMailBody(env, m) {
  const site = env.SITE_URL || 'https://hirjarat.hu';
  const effective = String(m.effective || '');
  return {
    subject: m.subject,
    text: `${m.intro}\n\nMi változik:\n${m.items.map((i) => '- ' + i).join('\n')}\n\nA teljes szöveg: ${site}/adatvedelem.html\n\n${m.outro}`,
    html: mailRoute({
      code: 'H3', color: '#3F9C2C', title: m.title, chip: effective ? `Hatályos: ${effective}` : '',
      paragraphs: [m.intro], heading: 'Mi változik', items: m.items, after: [m.outro],
      button: { url: `${site}/adatvedelem.html`, label: 'A tájékoztató elolvasása' },
    }),
  };
}

// Kézi adatvédelmi levél: a meglévő márkázott sablon, szabad szöveggel.
function manualPolicyMailBody(env,m) {
  const site=env.SITE_URL || 'https://hirjarat.hu';
  const url=site+'/adatvedelem.html';
  return {subject:m.subject,text:m.message+'\n\nAdatkezelési tájékoztató: '+url+'\nKapcsolat: support@hirjarat.hu',
    html:mailRoute({code:'H3',color:'#3F9C2C',title:m.title,paragraphs:m.message.split(/\r?\n/).filter(Boolean),
      after:['Kérdés esetén: support@hirjarat.hu'],button:{url,label:'Az adatkezelési tájékoztató elolvasása'}})};
}
async function notifyManualPolicy(env,budget) {
  const campaign=await activeManualMail(env.DB);
  if(!campaign||!campaign.approved_at)return;
  const finish=async()=>{
    const counts=await manualCounts(env.DB,campaign);
    if(counts.sent>=counts.recipients)await env.DB.batch([
      env.DB.prepare('UPDATE manual_policy_mail SET completed_at=? WHERE id=? AND completed_at IS NULL').bind(now(),campaign.id),
      env.DB.prepare('DELETE FROM manual_policy_sent WHERE campaign=?').bind(campaign.id),
    ]);
  };
  if(!canSend(env,budget)){await finish();return;}
  const {results}=await env.DB.prepare(
    'SELECT id,email FROM users WHERE email IS NOT NULL AND created_at <= ? AND id NOT IN (SELECT user_id FROM manual_policy_sent WHERE campaign=?) ORDER BY created_at,id LIMIT ?'
  ).bind(campaign.approved_at,campaign.id,budget.total).all();
  const mail=manualPolicyMailBody(env,campaign);
  for(const u of results){
    if(!canSend(env,budget))break;
    // A törölt fiók a lekérés után sem kaphat új értesítőt.
    const active=await env.DB.prepare('SELECT email FROM users WHERE id=? AND email IS NOT NULL').bind(u.id).first();
    if(!active)continue;
    try{
      await sendFromBudget(env,budget,active.email,mail.subject,mail.text,mail.html);
      await env.DB.prepare('INSERT OR IGNORE INTO manual_policy_sent(campaign,user_id) SELECT ?,id FROM users WHERE id=?').bind(campaign.id,u.id).run();
    }catch(e){console.error('manual privacy mail failed',e&&e.message);break;}
  }
  await finish();
}

// A levél csak akkor megy ki, ha a szerkesztő a Moderálás oldalon jóváhagyta.
async function notifyPolicyChange(env, budget) {
  const p = await syncPolicy(env);
  if (!p || !p.since || !p.approved || !canSend(env, budget)) return;
  const { change, version } = p;
  const { results } = await env.DB.prepare(
    `SELECT id, email FROM users WHERE email IS NOT NULL AND created_at < ?
     AND id NOT IN (SELECT user_id FROM policy_notified WHERE version = ?) ORDER BY created_at LIMIT ?`
  ).bind(p.since, version, budget.total).all();
  const mail = policyMailBody(env, await policyMail(env, p));
  for (const u of results) {
    if (!canSend(env, budget)) break;
    try {
      await sendFromBudget(env, budget, u.email, mail.subject, mail.text, mail.html);
      await env.DB.prepare('INSERT OR IGNORE INTO policy_notified (user_id, version) VALUES (?, ?)').bind(u.id, version).run();
    } catch (e) { console.error('policy notify failed', e && e.message); break; }
  }
}

// A napi keretből előbb a tájékoztató-változás megy, aztán az inaktív fiókok figyelmeztetése,
// a maradékból az új térkép értesítője.
async function dailyMail(env) {
  const budget = mailBudget(env);
  await notifyPolicyChange(env, budget);
  await notifyManualPolicy(env, budget);
  await cleanupInactive(env, budget);
  await notifyNewEdition(env, budget);
}

// Aki INACTIVE_DAYS óta nem használta a fiókját, azt WARN_DAYS nappal előtte figyelmeztetjük, aztán töröljük.
// Ha a figyelmeztetés nem ment ki (például elfogyott a napi keret), nem törlünk.
async function cleanupInactive(env, budget) {
  await ensureSchema(env);
  const day = 86400000;
  const active = 'COALESCE(last_seen, created_at)';
  const { results: gone } = await env.DB.prepare(
    `SELECT id FROM users WHERE ${active} < ? AND warned_at IS NOT NULL AND warned_at < ? LIMIT 200`
  ).bind(now() - INACTIVE_DAYS * day, now() - (WARN_DAYS - 2) * day).all();
  for (const u of gone) await deleteUser(env, u.id);
  if (!canSend(env, budget)) return;
  const { results } = await env.DB.prepare(
    `SELECT id, email FROM users WHERE email IS NOT NULL AND warned_at IS NULL AND ${active} < ? ORDER BY ${active} LIMIT ?`
  ).bind(now() - (INACTIVE_DAYS - WARN_DAYS) * day, budget.total).all();
  const m = inactiveMailBody(env);
  for (const u of results) {
    if (!canSend(env, budget)) break;
    try {
      await sendFromBudget(env, budget, u.email, m.subject, m.text, m.html);
      await env.DB.prepare('UPDATE users SET warned_at = ? WHERE id = ?').bind(now(), u.id).run();
    } catch (e) { console.error('inactive warn failed', e && e.message); break; }
  }
}

function loginMailBody(link) {
  return {
    subject: 'Belépés a Hírjáratra',
    text: `Kattints erre a linkre a belépéshez (${LOGIN_LINK_MINUTES} percig érvényes): ${link}\n\nHa nem te kérted, hagyd figyelmen kívül ezt a levelet.`,
    html: mailRoute({
      code: 'H2', color: '#005CA5', title: 'Belépés a Hírjáratra', chip: `${LOGIN_LINK_MINUTES} percig érvényes`,
      paragraphs: [`A gombra kattintva beléphetsz. A link ${LOGIN_LINK_MINUTES} percig érvényes, és csak egyszer használható.`],
      button: { url: link, label: 'Belépés' }, small: 'Ha nem te kérted, hagyd figyelmen kívül ezt a levelet.',
    }),
  };
}

function inactiveMailBody(env) {
  const site = env.SITE_URL || 'https://hirjarat.hu';
  const lines = [
    `Régóta nem jártál a Hírjáraton bejelentkezve. Ha ${WARN_DAYS} napon belül nem lépsz be, a fiókodat a hozzászólásaiddal és mentéseiddel együtt töröljük.`,
    'Ha meg akarod tartani, csak lépj be (vagy nyisd meg az oldalt, ha még be vagy jelentkezve). Ha nem kell, nincs teendőd.',
  ];
  return {
    subject: 'Törlődik a Hírjárat-fiókod, ha nem lépsz be',
    text: `${lines.join('\n\n')}\n\nBelépés: ${site}/belepes.html`,
    html: mailRoute({
      code: 'H1', color: '#E41F18', title: 'Megtartod a fiókodat?', chip: `${WARN_DAYS} napod van belépni`,
      paragraphs: lines, button: { url: `${site}/belepes.html?vissza=%2Ffiok.html`, label: 'Belépek' },
    }),
  };
}

function editionMailBody(env, ed, id, unsub) {
  const site = env.SITE_URL || 'https://hirjarat.hu';
  const title = String(ed.title || `${ed.month} vonalai`);
  // Vonalanként a hónap kész (nem piszkozat) megállói.
  const live = new Set((ed.stations || []).filter((st) => !st.draft && String(st.name || '').trim()).map((st) => st.id));
  const mapLines = (ed.lines || []).map((l) => ({
    code: String(l.code || ''), name: String(l.name || ''),
    color: /^#[0-9a-f]{6}$/i.test(l.color) ? l.color : '#16181D',
    count: (l.stops || []).filter((sid) => live.has(sid)).length,
  })).filter((l) => l.count > 0);
  const page = `${site}/leiratkozas?t=${unsub}`;
  return {
    subject: `Új Hírjárat-térkép: ${title}`,
    text: `Megjelent a havi térkép: ${title}\n${site}/?ho=${id}\n\nLeiratkozás egy kattintással: ${page}`,
    html: mailTicket({
      title: `Megjelent: ${title}`, chip: 'Új járat', lines: mapLines,
      paragraphs: ['Elkészült a hónap metrótérképe. Nézd meg, melyik megállónál hol tartanak a hírek.'],
      button: { url: `${site}/?ho=${id}`, label: 'A térkép megnyitása' },
      small: 'Ha nem kérsz több ilyen levelet,', smallLink: { url: page, label: 'itt leiratkozhatsz.' },
    }),
    // A levelezők (Gmail, Apple Mail) ebből rakják ki a saját „Leiratkozás” gombjukat (RFC 8058).
    headers: { 'List-Unsubscribe': `<${site}/api/leiratkozas?t=${unsub}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
  };
}

// A szerkesztő tesztlevelei: ugyanaz a levél, ami élesben kimegy, de csak egy általa megadott címre, és a linkek nem élesek.
// Ha még nincs közzétett hónap, a térképes levél egy kitalált hónappal megy.
async function testMail(env, user, kind, to) {
  const site = env.SITE_URL || 'https://hirjarat.hu';
  let m;
  if (kind === 'belepes') m = loginMailBody(`${site}/belepes.html#belepo=teszt`);
  else if (kind === 'biztonsag-siker') m = securityMailBody('Kétlépcsős azonosítás bekapcsolva, új munkatársi belépés',{device:'Minta eszköz · Böngésző',test:true});
  else if (kind === 'biztonsag-riasztas') m = securityMailBody('Többszöri sikertelen kétlépcsős azonosítás',{device:'Minta eszköz · Böngésző',test:true});
  else if (kind === 'biztonsag-kikapcsolas') m = securityMailBody('Kétlépcsős azonosítás kikapcsolva',{device:'Minta eszköz · Böngésző',test:true});
  else if (kind === 'inaktiv') m = inactiveMailBody(env);
  else if (kind === 'terkep') {
    const data = await loadMaps(env, false);
    const ids = Object.keys(data.editions || {}).sort();
    const id = ids[ids.length - 1];
    const ed = id ? data.editions[id] : {
      month: 'Teszt hónap',
      lines: MAIL.lines.map((color, i) => ({ code: `H${i + 1}`, name: ['Politika', 'Gazdaság', 'Tudomány', 'Kultúra'][i], color, stops: [`s${i}`] })),
      stations: MAIL.lines.map((c, i) => ({ id: `s${i}`, name: 'Teszt megálló' })),
    };
    m = editionMailBody(env, ed, id || 'teszt', user.unsub || 'teszt');
  } else if (kind === 'adatvedelem') {
    const p = await syncPolicy(env);
    if (!p) return 'Nincs adatvédelmi változás, amiről levelet lehetne küldeni.';
    m = policyMailBody(env, await policyMail(env, p));
  } else return 'Ismeretlen levéltípus.';
  await sendEmail(env, to, `[Teszt] ${m.subject}`, m.text, m.html, m.headers);
  return null;
}

async function notifyNewEdition(env, budget) {
  await ensureSchema(env);
  const data = await loadMaps(env, false);
  const ids = Object.keys(data.editions || {}).sort();
  const latest = ids[ids.length - 1];
  if (!latest) return;
  const ed = data.editions[latest];
  const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'notify_edition'").first();
  // Új hónap: a korábbi hónap kiküldési listája már nem kell.
  if (!row || row.value !== latest) {
    await env.DB.batch([
      env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('notify_edition', ?)").bind(latest),
      env.DB.prepare('DELETE FROM notified WHERE edition != ?').bind(latest),
    ]);
  }
  // Aki ma nem fért bele a keretbe, a következő napokon kapja meg.
  if (!canSend(env, budget)) return;
  const { results } = await env.DB.prepare(
    `SELECT u.id, u.email, u.unsub FROM users u JOIN newsletter_consent nc ON nc.user_id = u.id WHERE u.email IS NOT NULL
     AND u.id NOT IN (SELECT user_id FROM notified WHERE edition = ?) ORDER BY u.created_at LIMIT ?`
  ).bind(latest, budget.total).all();
  for (const u of results) {
    if (!canSend(env, budget)) break;
    try {
      // Közvetlenül küldés előtt újra ellenőrizzük a feliratkozást.
      await env.DB.prepare('UPDATE users SET unsub = COALESCE(unsub, ?) WHERE id = ?').bind(randomToken(), u.id).run();
      const active = await env.DB.prepare('SELECT u.email, u.unsub FROM users u JOIN newsletter_consent nc ON nc.user_id = u.id WHERE u.id = ? AND u.email IS NOT NULL').bind(u.id).first();
      if (!active) continue;
      const m = editionMailBody(env, ed, latest, active.unsub);
      await sendFromBudget(env, budget, active.email, m.subject, m.text, m.html, m.headers);
      await env.DB.prepare('INSERT OR IGNORE INTO notified (user_id, edition) VALUES (?, ?)').bind(u.id, latest).run();
    } catch (e) { console.error('notify failed', e && e.message); break; }
  }
}

// ---------- megosztási előnézet ----------

// A főoldal fejlécébe a látható hónap címe és első hírei kerülnek, így egy hónap linkje
// (például /?ho=2026-09) megosztáskor a saját címével jelenik meg a közösségi oldalakon.
// A public/_headers biztonsági fejlécei a Worker válaszára nem mindig kerülnek rá, ezért itt is beállítjuk őket.
const PAGE_HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'content-security-policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; style-src-elem 'self'; style-src-attr 'unsafe-inline'; object-src 'none'; script-src 'self' https://static.cloudflareinsights.com; connect-src 'self' https://cloudflareinsights.com; font-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'none'; report-uri /api/security/csp-report",
  'content-security-policy-report-only': "style-src-attr 'none'; report-uri /api/security/csp-report",
  'x-frame-options': 'DENY',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
  'strict-transport-security': 'max-age=31536000',
  'cache-control': 'no-cache',
};

async function homePage(req, env, url) {
  const res = await env.ASSETS.fetch(req);
  if (!res.ok || !(res.headers.get('content-type') || '').includes('text/html')) return res;
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(PAGE_HEADERS)) headers.set(k, v);
  headers.delete('content-length');
  headers.delete('etag');
  const maps = await loadMaps(env, false);
  const { editions } = maps;
  const visible = (e) => (e.stations || []).filter((s) => !s.draft && String(s.name || '').trim());
  const ids = Object.keys(editions).filter((id) => visible(editions[id]).length).sort();
  const want = url.searchParams.get('ho');
  const id = ids.includes(want) ? want : ids[ids.length - 1];
  // A térkép, a belépett felhasználó, a hónap hozzászólásai és a mentései is az oldallal együtt mennek,
  // így a főoldal egyetlen szerverhívásból kirajzolódik. Ami itt nem sikerül, azt a böngésző külön kéri le.
  const boot = { maps };
  if (env.DB) {
    try {
      const user = await currentUser(req, env);
      const pub = publicUser(env, user);
      if (pub) delete pub.email;
      const [comments, favorites] = await Promise.all([id ? listComments(env, id, user) : [], listFavorites(env, user)]);
      Object.assign(boot, { user: pub, edition: id || null, comments, favorites });
    } catch (e) { console.error('home boot failed', e && e.message); }
  }
  // Személyes adat is lehet benne, ezért közös gyorsítótár nem tárolhatja.
  headers.set('cache-control', 'private, no-store');
  const bootHtml = `<script type="application/json" id="kezdoAdat">${JSON.stringify(boot).replace(/</g, '\\u003c')}</script>\n`;
  const rw = new HTMLRewriter()
    .on('script[src="/fiok.js"]', { element(el) { el.before(bootHtml, { html: true }); } });
  if (!id) return rw.transform(new Response(res.body, { status: res.status, headers }));
  const ed = editions[id];
  const real = (t) => { t = String(t || '').trim(); return t && !t.includes('[') ? t : ''; };
  const title = id === want ? `${ed.year}. ${String(ed.month || '').toLowerCase()} hírei metrótérképen | Hírjárat` : 'Hírjárat – Magyarországi és nemzetközi hírek metrótérképen';
  const day = (s) => { const m = String(s.date || '').match(/(\d+)\.?\s*$/); return m ? +m[1] : 99; };
  const names = visible(ed).sort((a, b) => day(a) - day(b)).slice(0, 3).map((s) => String(s.name).replace(/\s+/g, ' ').trim());
  const desc = `${ed.year}. ${String(ed.month || '').toLowerCase()} hírei metrótérképen: ${names.join(', ')}${visible(ed).length > 3 ? ' és a többi megálló' : ''}.`;
  const pageUrl = `${env.SITE_URL || url.origin}/${id === want ? `?ho=${id}` : ''}`;
  const set = (v) => ({ element(el) { el.setAttribute('content', v); } });
  return rw
    .on('title', { element(el) { el.setInnerContent(title); } })
    .on('#cards', { element(el) { el.setInnerContent(cardHtml(id, ed), { html: true }); } })
    .on('meta[name="description"]', set(desc))
    .on('meta[property="og:title"]', set(title))
    .on('meta[property="og:description"]', set(desc))
    .on('meta[property="og:url"]', set(pageUrl))
    .on('link[rel="canonical"]', { element(el) { el.setAttribute('href', pageUrl); } })
    .transform(new Response(res.body, { status: res.status, headers }));
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/api/security/csp-report') return receiveCspReport(req);
    if (url.pathname.startsWith('/api/')) {
      if (!env.DB) return err(503, 'A fiókok még nincsenek beállítva.');
      try { return await api(req, env, url); }
      catch (e) { console.error('API request failed', e instanceof Error ? e.name : 'UnknownError'); return err(500, 'Valami hiba történt. Próbáld újra.'); }
    }
    if (url.pathname === '/cikk-instagram.js') {
      const headers={'cache-control':'private, no-store','vary':'Cookie','x-robots-tag':'noindex','x-content-type-options':'nosniff'};
      if(!env.DB)return new Response('Nem elérhető.',{status:503,headers});
      try {
        await ensureSchema(env);
        const user=await currentUser(req,env);
        if(!canEdit(user,isAdmin(env,user)))return new Response('Nincs jogosultságod.',{status:403,headers});
        const asset=await env.ASSETS.fetch(req),out=new Headers(asset.headers);
        for(const [k,v] of Object.entries(headers))out.set(k,v);
        return new Response(asset.body,{status:asset.status,headers:out});
      }catch{return new Response('Nem elérhető.',{status:503,headers});}
    }
    if (['/szerkeszto', '/szerkeszto.html', '/kiadas', '/kiadas.html', '/moderacio', '/moderacio.html', '/megfeleles', '/megfeleles.html'].includes(url.pathname)) {
      if (!env.DB) return new Response('A szerkesztő adatbázisa még nincs beállítva.', {
        status: 503,
        headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
      });
      try {
        await ensureSchema(env);
        const user = await currentUser(req, env);
        if (!user) return redirect(`/belepes.html?vissza=${encodeURIComponent(url.pathname + url.search)}`);
        const moderation = url.pathname.startsWith('/moderacio');
        if (!(moderation ? canModerate(user,isAdmin(env,user)) || canEdit(user,isAdmin(env,user)) : canEdit(user,isAdmin(env,user)))) {
          return new Response('Ehhez megfelelő szerepkör szükséges.', {
            status: 403,
            headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
          });
        }
        const asset = await env.ASSETS.fetch(req);
        const headers = new Headers(asset.headers);
        for (const [k,v] of Object.entries(PAGE_HEADERS)) if (!headers.has(k)) headers.set(k,v);
        headers.set('cache-control', 'private, no-store');
        headers.set('x-robots-tag', 'noindex');
        if (url.pathname.startsWith('/szerkeszto')) {
          const csp = headers.get('content-security-policy') || PAGE_HEADERS['content-security-policy'];
          headers.set('content-security-policy', csp.replace("img-src 'self' data:", "img-src 'self' data: blob:") + "; media-src 'self' blob:");
        }
        return new Response(asset.body, { status: asset.status, headers });
      } catch (e) {
        console.error('editor access check failed', e && e.message);
        return err(500, 'Nem sikerült ellenőrizni a szerkesztői jogosultságot.');
      }
    }
    if (url.pathname === '/kereses') {
      try {
        const query = url.searchParams.get('q');
        const maps = query?.trim() ? await publicNewsMaps(env) : { editions: {} };
        return new Response(searchDocument(maps, query, url.searchParams.get('oldal')), {
          headers: { ...PAGE_HEADERS, 'content-type': 'text/html; charset=utf-8', 'x-robots-tag': 'noindex',
            'content-security-policy': PAGE_HEADERS['content-security-policy'].replace("form-action 'none'", "form-action 'self'") },
        });
      } catch (error) {
        console.error('news search failed', error && error.message);
        return new Response('A keresés átmenetileg nem érhető el.', { status: 503,
          headers: { 'content-type': 'text/plain; charset=utf-8', 'retry-after': '60' } });
      }
    }
    if (['/sitemap.xml', '/sitemap-news.xml'].includes(url.pathname) || url.pathname.startsWith('/hirek/') || ['/archivum', '/archivum.html'].includes(url.pathname)) {
      try {
        const mapData = await loadMaps(env, false);
        const publication = await loadNewsPublication(env);
        const maps = addIndividualToSeo(mapData, publication, await listIndividual(env,{publicAuthors:url.pathname.startsWith('/hirek/')}));
        const origin = (env.SITE_URL || 'https://hirjarat.hu').replace(/\/$/, '');
        if (url.pathname === '/sitemap.xml') return new Response(sitemapXml(maps, origin), {
          headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' },
        });
        if (url.pathname === '/sitemap-news.xml') return new Response(newsSitemapXml(maps, origin, publication), {
          headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' },
        });
        if (url.pathname.startsWith('/hirek/')) {
          const article = articleDocument(maps, url.pathname, origin, publication);
          if (!article) return new Response('Ez a hír nem található.', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', 'x-robots-tag': 'noindex' } });
          return new Response(article.html, { headers: { ...PAGE_HEADERS, 'content-type': 'text/html; charset=utf-8' } });
        }
        const res = await env.ASSETS.fetch(req);
        if (!res.ok || !(res.headers.get('content-type') || '').includes('text/html')) return res;
        const headers = new Headers(res.headers);
        headers.delete('content-length'); headers.delete('etag'); headers.set('cache-control', 'no-cache');
        const html = archiveHtml(maps);
        return new HTMLRewriter().on('#archive', { element(el) { if (html) el.setInnerContent(html, { html: true }); } })
          .transform(new Response(res.body, { status: res.status, headers }));
      } catch (e) {
        console.error('SEO view failed', e && e.message);
        return new Response('Átmenetileg nem elérhető. Próbáld újra később.', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8', 'retry-after': '60' } });
      }
    }
    if (url.pathname === '/' || url.pathname === '/index.html') {
      try { return await homePage(req, env, url); }
      catch (e) { console.error('home preview failed', e && e.message); }
    }
    return env.ASSETS.fetch(req);
  },
  async scheduled(event, env, ctx) {
    if (env.DB) ctx.waitUntil((async () => {
      await ensureSchema(env);
      await env.DB.batch([
        env.DB.prepare('DELETE FROM login_tokens WHERE expires_at <= ?').bind(now()),
        env.DB.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(now()),
        env.DB.prepare('DELETE FROM rate WHERE ts < ?').bind(now() - 86400000),
        env.DB.prepare('DELETE FROM session_security WHERE NOT EXISTS(SELECT 1 FROM sessions WHERE sessions.id=session_security.session_id)'),
        env.DB.prepare('UPDATE session_security SET pending_secret=NULL,pending_version=NULL WHERE created_at < ? AND pending_secret IS NOT NULL').bind(now()-FRESH_MS),
        env.DB.prepare('DELETE FROM mfa_attempts WHERE window_start < ?').bind(now()-86400000),
      ]);
      await env.DB.prepare('DELETE FROM news_reports WHERE created_at < ?').bind(now() - 90 * 86400000).run();
      await env.DB.prepare('DELETE FROM account_access_log WHERE created_at < ?').bind(now() - 90 * 86400000).run();
      await dailyMail(env);
    })());
  },
};
