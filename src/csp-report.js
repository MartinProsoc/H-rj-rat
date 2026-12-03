// CSP telemetry is untrusted. Never log the payload, full URLs, samples, cookies or IPs.
const MAX_BYTES = 8192;
const DIRECTIVES = new Set([
  'default-src','script-src','script-src-elem','script-src-attr','style-src','style-src-elem',
  'style-src-attr','img-src','connect-src','font-src','frame-src','child-src','worker-src',
  'object-src','media-src','manifest-src','frame-ancestors','base-uri','form-action',
  'prefetch-src','navigate-to','require-trusted-types-for','trusted-types'
]);
function reply(status) {
  return new Response(null, {status, headers: {'cache-control':'no-store','x-content-type-options':'nosniff'}});
}
function pageGroup(path) {
  if (path === '/' || path === '/index.html') return 'home';
  if (path.startsWith('/hirek/')) return 'article';
  if (/^\/(szerkeszto|kiadas|moderacio|megfeleles)(\.html)?$/.test(path)) return 'editor';
  return 'other';
}
function blockedType(value, origin) {
  if (typeof value !== 'string') return 'unknown';
  if (['inline','eval','wasm-eval','data','blob'].includes(value)) return value;
  try {
    const url = new URL(value);
    if (url.protocol === 'data:' || url.protocol === 'blob:') return url.protocol.slice(0,-1);
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.origin === origin ? 'same-origin' : 'external';
  } catch {}
  return 'unknown';
}
export async function receiveCspReport(req, log = console.warn) {
  if (req.method !== 'POST') return reply(405);
  if ((req.headers.get('content-type') || '').split(';')[0].trim().toLowerCase() !== 'application/csp-report') return reply(415);
  const length = req.headers.get('content-length');
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > MAX_BYTES)) return reply(413);
  if (!req.body) return reply(400);
  const reader = req.body.getReader();
  let total = 0, raw = '';
  const decoder = new TextDecoder();
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BYTES) { await reader.cancel(); return reply(413); }
      raw += decoder.decode(value, {stream:true});
    }
    raw += decoder.decode();
    const report = JSON.parse(raw)?.['csp-report'];
    if (!report || typeof report !== 'object' || Array.isArray(report)) return reply(400);
    const origin = new URL(req.url).origin;
    if (typeof report['document-uri'] !== 'string') return reply(400);
    const document = new URL(report['document-uri']);
    if (document.origin !== origin) return reply(400);
    const directive = report['effective-directive'];
    if (!DIRECTIVES.has(directive)) return reply(400);
    const disposition = report.disposition;
    if (disposition !== 'report' && disposition !== 'enforce' && disposition !== undefined) return reply(400);
    log('csp-violation', {directive, disposition: disposition || 'unknown',
      page: pageGroup(document.pathname), blocked: blockedType(report['blocked-uri'], origin)});
    return reply(204);
  } catch { return reply(400); }
  finally { reader.releaseLock(); }
}
