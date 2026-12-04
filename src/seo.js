import { cleanPredecessor, findNews, storyTimeline } from './news-discovery.js';
import { publicationKey } from './news-publication.js';
import { imagePath, newsImageIds, IMAGE_LICENSES, httpUrl } from './individual-news.js';
// Public SEO views; only published editions supplied by loadMaps(env, false).
function esc(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

function real(value){const s=String(value??'').trim();return s&&!s.includes('[')?s:'';}

function oneLine(value){return String(value??'').replace(/\s+/g,' ').trim();}

function visibleStations(edition){return (edition?.stations||[]).filter(s=>!s.draft&&oneLine(s.name));}

function articlePath(month,station){const id=String(station?.id??'');return /^\d{4}-\d{2}$/.test(month)&&id&&id!=='.'&&id!=='..'&&real(station.summary)?`/hirek/${month}/${encodeURIComponent(id)}`:'';}

function monthLabel(edition){return `${edition.year}. ${String(edition.month||'').toLowerCase()}`;}

function day(station){if(station.individual)return Number(String(station.date).slice(-2))||99;const m=String(station.date||'').match(/(\d+)\.?\s*$/);return m?Number(m[1]):99;}

function sourceHtml(source,compact=false){return real(source).split(/(https?:\/\/[^\s<>"']+)/gi).map((part,i)=>{if(i%2){try{const u=new URL(part);if(u.protocol==='https:'||u.protocol==='http:')return `<a href="${esc(part)}">${esc(compact?u.hostname.replace(/^www\./i,'')+' · Eredeti cikk ↗':part)}</a>`;}catch{}}return esc(part);}).join('');}

function cardHtml(month,edition){return visibleStations(edition).sort((a,b)=>day(a)-day(b)).map(s=>{const path=articlePath(month,s),summary=real(s.summary),source=real(s.source);return `<article class="card" id="m-${esc(s.id)}">${s.date?`<p class="date">${esc(s.date)}</p>`:''}<h3>${esc(oneLine(s.name))}</h3>${summary?`<p>${esc(summary)}</p>`:''}${source?`<p class="src">Forrás: ${sourceHtml(source)}</p>`:''}${path?`<p><a class="more" href="${esc(path)}">A hír önálló oldala →</a></p>`:''}</article>`;}).join('');}

function sitemapXml(maps,origin){const urls=['/','/archivum','/rolunk','/adatvedelem','/feltetelek','/copyright','/szerkesztosegi-alapelvek','/szerkesztoseg'];for(const [month,ed] of Object.entries(maps.editions||{}).sort()){const stations=visibleStations(ed);if(!/^\d{4}-\d{2}$/.test(month)||!stations.length)continue;if(stations.some(s=>!s.individual))urls.push(`/?ho=${month}`);for(const s of stations){const p=articlePath(month,s);if(p)urls.push(p);}}return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+[...new Set(urls)].map(p=>`  <url><loc>${esc(origin+p)}</loc></url>`).join('\n')+'\n</urlset>\n';}

function isoDate(value){return Number.isFinite(value)&&value>0&&value<=8640000000000000?new Date(value).toISOString():'';}
function publicationLabel(value){return new Intl.DateTimeFormat('hu-HU',{timeZone:'Europe/Budapest',year:'numeric',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(value));}
function publicationTime(value,label){const iso=isoDate(value);return iso?`<p class="date">${label}: <time datetime="${iso}">${esc(publicationLabel(value))}</time></p>`:'';}
function newsSitemapXml(maps,origin,publication=new Map(),now=Date.now()){
  const items=[];
  for(const [month,ed] of Object.entries(maps.editions||{})){
    for(const s of visibleStations(ed)){
      const path=articlePath(month,s),title=oneLine(s.name),p=publication.get(publicationKey(month,s.id));
      if(!path||!real(title)||!real(s.source)||!isoDate(p?.published_at)||p.published_at>now||p.published_at<now-48*3600000)continue;
      items.push({path,title,published:p.published_at});
    }
  }
  items.sort((a,b)=>b.published-a.published||a.path.localeCompare(b.path));
  const unique=[...new Map(items.map(x=>[x.path,x])).values()].slice(0,1000);
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n'+unique.map(x=>`  <url><loc>${esc(origin+x.path)}</loc><news:news><news:publication><news:name>Hírjárat</news:name><news:language>hu</news:language></news:publication><news:publication_date>${isoDate(x.published)}</news:publication_date><news:title>${esc(x.title)}</news:title></news:news></url>`).join('\n')+'\n</urlset>\n';
}

function photoHtml(photo,name,cover=false,preview=false){
  const publicUrl=imagePath(photo.image);
  const url=preview?publicUrl.replace('/api/news-image/','/api/admin/editor/images/'):publicUrl;if(!url)return '';
  const rights=photo.rights;
  const license=rights&&Object.prototype.hasOwnProperty.call(IMAGE_LICENSES,rights.license)?IMAGE_LICENSES[rights.license]:null;
  const link=(url,label)=>httpUrl(url)?`<a href="${esc(httpUrl(url))}" rel="noopener noreferrer">${esc(label)}</a>`:'';
  const licenseText=license?(link(license.url||rights.licenseUrl,license.label)||esc(license.label)):'';
  const credit=photo.credit?'Fotó: '+esc(photo.credit):'';
  const details=[link(rights?.sourceUrl,'Eredeti kép'),licenseText].filter(Boolean).map(item=>`<span>${item}</span>`).join('');
  const changes=rights?.changes?'Módosítás: '+esc(rights.changes):'';
  const caption=[photo.caption?`<span class="hj-photo-caption">${esc(photo.caption)}</span>`:'',credit?`<span class="hj-photo-credit">${credit}</span>`:'',details?`<span class="hj-photo-meta">${details}</span>`:'',changes?`<span class="hj-photo-changes">${changes}</span>`:''].join('');
  return `<figure class="hj-article-image"><img src="${esc(url)}" alt="${esc(photo.alt||name)}"${cover?' fetchpriority="high"':' loading="lazy" decoding="async"'}>${caption?`<figcaption>${caption}</figcaption>`:''}</figure>`;
}
// Remove one existing outer quotation pair for legacy manually quoted blocks.
function quoteText(value){
  const text=String(value||'').trim();
  const pairs=[['„','”'],['„','“'],['“','”'],['"','"'],['«','»'],['»','«'],['‘','’'],["'","'"]];
  const pair=pairs.find(([open,close])=>text.startsWith(open)&&text.endsWith(close)&&text.length>2);
  return pair?text.slice(pair[0].length,-pair[1].length).trim():text;
}
function blocksHtml(s,name,preview=false){
  if(!s.individual||!Array.isArray(s.blocks))return `<p class="hj-article-text">${esc(preview?s.summary:real(s.summary))}</p>`;
  return s.blocks.map(b=>{
    if(b.type==='text')return b.text.split(/\n\s*\n/).map(t=>`<p class="hj-article-text">${esc(t)}</p>`).join('');
    if(b.type==='heading')return `<h2 class="hj-article-heading">${esc(b.text)}</h2>`;
    if(b.type==='quote')return `<blockquote class="hj-article-quote"><p>„${esc(quoteText(b.text))}”</p>${b.credit?`<footer><span aria-hidden="true">—</span> <cite>${esc(b.credit)}</cite></footer>`:''}</blockquote>`;
    if(b.type==='image')return photoHtml(b,name,false,preview);
    if(b.type==='gallery')return `<section class="hj-gallery" aria-label="Képgaléria"><div class="hj-gallery-track" tabindex="0" role="group" aria-label="Lapozható képek">${b.images.map(p=>photoHtml(p,name,false,preview)).join('')}</div><div class="hj-gallery-controls" hidden><button type="button" data-gallery-prev aria-label="Előző kép">←</button><span data-gallery-count aria-live="polite"></span><button type="button" data-gallery-next aria-label="Következő kép">→</button></div><p class="hj-gallery-hint">Lapozz a képek között.</p></section>`;
    return '';
  }).join('');
}
function articleDocument(maps,path,origin,publication=new Map(),{preview=false,instagram=false}={}){
  const match=path.match(/^\/hirek\/(\d{4}-\d{2})\/([^/]+)$/);if(!match)return null;
  let id;try{id=decodeURIComponent(match[2]);}catch{return null;}
  const month=match[1],ed=maps.editions?.[month],s=visibleStations(ed).find(x=>String(x.id)===id);
  if(!s||(!preview&&!articlePath(month,s)))return null;
  const canonical=origin+(articlePath(month,s)||path),name=oneLine(s.name),summary=preview?String(s.summary||''):real(s.summary),description=oneLine(summary).slice(0,200),title=`${name} – ${monthLabel(ed)} | Hírjárat`;
  const source=preview?String(s.source||''):real(s.source),mapUrl=s.individual?'/?nezet=hirek':`/?ho=${month}#m-${encodeURIComponent(id)}`;
  const image=s.individual?imagePath(s.image):'';
  const shareImage=image||(s.individual?imagePath(newsImageIds(s)[0]):'');
  const p=publication.get(publicationKey(month,s.id));
  const published=isoDate(p?.published_at),modified=isoDate(p?.modified_at);
  const schema={'@context':'https://schema.org','@type':published&&source?'NewsArticle':'Article',headline:name,description:oneLine(summary),articleBody:summary,inLanguage:'hu',mainEntityOfPage:canonical,publisher:{'@type':'Organization',name:'Hírjárat',url:origin+'/',logo:{'@type':'ImageObject',url:origin+'/apple-touch-icon.png'}}};
  const author=oneLine(s.individual?s.author:'')||'Hírjárat';
  const profiles=preview||instagram?[]:s.authorProfiles||[];
  const byline=author.split(',').map(oneLine).filter(Boolean).map(name=>{
    const matches=profiles.filter(p=>p.name===name);
    const href=matches.length===1?'/szerkesztoseg?tag='+encodeURIComponent(matches[0].id):'';
    return {name,href};
  });
  const organization=author==='Hírjárat'&&!byline[0]?.href;
  const authors=byline.map(({name,href})=>({'@type':'Person',name,...(href?{url:origin+href}:{})}));
  schema.author=organization?{'@type':'Organization',name:'Hírjárat',url:origin+'/szerkesztoseg'}:authors.length===1?authors[0]:authors;
  const bylineHtml=organization?'<a href="/szerkesztoseg">Hírjárat</a>':byline.map(({name,href})=>href?`<a rel="author" href="${esc(href)}">${esc(name)}</a>`:`<strong>${esc(name)}</strong>`).join(', ');
  // Third-party web publication permission is not necessarily social-media permission.
  const exportEnabled=instagram&&!preview&&s.individual===true;
  const exportPhoto=exportEnabled&&image&&s.imageRights?.license==='own'&&oneLine(s.imageCredit)&&oneLine(s.imageCredit).length<=160?image:'';
  const exportDate=published?publicationLabel(p.published_at):oneLine(s.date);
  const exportSource=oneLine(source).replace(/https?:\/\/[^\s<>"']+/gi,u=>{try{return new URL(u).hostname.replace(/^www\./i,'')}catch{return u}});
  const exportSummary=oneLine(summary);
  const images=s.individual?newsImageIds(s).map(imagePath).filter(Boolean):[];
  if(images.length)schema.image=images.map(p=>origin+p);
  if(published)schema.datePublished=published;
  if(modified&&(!published||p.modified_at>=p.published_at))schema.dateModified=modified;
  const json=JSON.stringify(schema).replace(/</g,'\\u003c');
  const related=visibleStations(ed).filter(x=>x!==s&&articlePath(month,x)).slice(0,5).map(x=>`<li><a href="${esc(articlePath(month,x))}"><div class="hj-related-copy">${x.date?`<span class="hj-related-date">${esc(x.date)}</span>`:''}<strong>${esc(oneLine(x.name))}</strong><span class="hj-related-excerpt">${esc(oneLine(real(x.summary)).slice(0,120))}${oneLine(real(x.summary)).length>120?'…':''}</span></div><span class="hj-related-arrow" aria-hidden="true">→</span></a></li>`).join('');
  return {canonical,html:`<!doctype html>
<html lang="hu"><head><meta charset="utf-8">
<link rel="icon" type="image/png" href="/apple-touch-icon.png">
<link rel="icon" type="image/svg+xml" sizes="any" href="/favicon.svg">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${preview?'Előnézet · ':''}${esc(title)}</title>${preview||exportEnabled?'<meta name="robots" content="noindex,nofollow,noarchive">':`<meta name="description" content="${esc(description)}"><link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="article"><meta property="og:site_name" content="Hírjárat"><meta property="og:locale" content="hu_HU"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${esc(canonical)}">${shareImage?`<meta property="og:image" content="${esc(origin+shareImage)}">`: ''}<meta name="twitter:card" content="${shareImage?'summary_large_image':'summary'}">`}
<link rel="stylesheet" href="/fonts.css"><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/egyedi-hirek.css">${preview||exportEnabled?'':`<script type="application/ld+json">${json}</script>`}</head>
<body>${exportEnabled?'<aside class="hj-preview-bar" aria-label="Szerkesztői Instagram-export"><div class="wrap"><div><strong>Instagram-kártya · Szerkesztői eszköz</strong><span>A közzétett cikk alapján készül.</span></div><a class="btn ghost" href="/szerkeszto?nezet=hirek">Vissza a szerkesztőbe</a></div></aside>':''}${preview?'<aside class="hj-preview-bar" aria-label="Szerkesztői előnézet"><div class="wrap"><div><strong>Olvasói szemmel · Privát előnézet</strong><span>A legutóbb mentett munkapéldány. Ez nem teszi közzé a cikket.</span></div><a class="btn ghost" href="/szerkeszto?nezet=hirek">Vissza a szerkesztőbe</a></div></aside>':''}<header class="top"><div class="wrap"><a class="brand" href="/"><span class="roundel" aria-hidden="true">H</span><b>Hírjárat</b></a><nav class="nav"><a href="/">Hírtérkép</a><a href="/kereses">Keresés</a><a href="/archivum">Archívum</a><a href="/rolunk">Rólunk</a></nav></div></header>
<main class="wrap page hj-article-page"><p class="eyebrow">Hírösszefoglaló · ${esc(monthLabel(ed))}</p><article class="card hj-article-card"><header class="hj-article-header"><h1>${esc(name)}</h1><p class="hj-byline">Szerző: ${bylineHtml}</p>${publicationTime(p?.published_at,'Közzétéve')}${modified&&(!published||p.modified_at>p.published_at)?publicationTime(p.modified_at,'Tartalmi módosítás'):''}${s.date?`<p class="date">Az esemény dátuma: ${esc(s.date)}</p>`:''}</header><div class="hj-article-content"${preview||exportEnabled?'':` data-read-edition="${esc(month)}" data-read-station="${esc(id)}"`}>${image?photoHtml({image:s.image,alt:s.imageAlt,caption:s.imageCaption,credit:s.imageCredit,rights:s.imageRights},name,true,preview):''}${blocksHtml(s,name,preview)}</div>${source?`<aside class="hj-article-source" aria-label="Forrás"><h2>Forrás</h2><p>${preview&&source.includes('[')?esc(source):sourceHtml(source,true)}</p></aside>`:''}<div class="hj-article-actions">${exportEnabled?`<button type="button" class="btn ghost" id="hj-instagram-open" data-author="${esc(author)}" data-date="${esc(exportDate)}" data-category="${esc(s.category||'Hírek')}" data-summary="${esc(exportSummary.length>480?exportSummary.slice(0,477)+'…':exportSummary)}" data-source="${esc(exportSource.slice(0,240))}" data-photo="${esc(exportPhoto)}" data-credit="${esc(exportPhoto?s.imageCredit:'')}">Instagram-kártya készítése</button>`:''}<a class="btn" href="${esc(mapUrl)}">${s.individual?'További egyedi hírek →':'Megnyitás a hírtérképen →'}</a></div></article>${exportEnabled?'':timelineHtml(maps,month,id)}${related?`<section class="hj-related-section" aria-labelledby="hj-related-title"><p class="eyebrow">Olvass tovább</p><h2 id="hj-related-title">További hírek ebből a hónapból</h2><ul class="hj-related-list">${related}</ul></section>`:''}<div class="hj-archive-action"><a class="btn ghost" href="/archivum">Összes havi hír →</a></div></main>${exportEnabled?`<dialog id="hj-instagram-dialog" class="hj-instagram-dialog" aria-labelledby="hj-instagram-title"><div class="hj-instagram-head"><div><p class="eyebrow">Megosztás</p><h2 id="hj-instagram-title">Instagram-kártya</h2></div><button type="button" id="hj-instagram-close" class="btn ghost" aria-label="Bezárás">×</button></div><p class="hint">Közzétett hír · 4:5 képarány. Külső fotók nem kerülnek a kártyára.</p><label class="hj-instagram-option"${exportPhoto?'':' hidden'}><input id="hj-instagram-photo" type="checkbox"${exportPhoto?' checked':''}> Saját borítókép használata</label><img id="hj-instagram-preview" alt="Instagram-kártya előnézete" hidden><p id="hj-instagram-status" role="status"></p><div class="hj-instagram-actions"><a class="btn" id="hj-instagram-download" hidden download>PNG letöltése</a><button type="button" class="btn ghost" id="hj-instagram-share" hidden>Kép megosztása</button></div></dialog>`:''}
<footer class="foot"><div class="wrap"><span>Hírjárat</span><span><a href="/rolunk#impresszum">Kapcsolat</a> · <a href="/adatvedelem">Adatvédelem</a> · <a href="/feltetelek">Feltételek</a> · <a href="/copyright">Szerzői jogok</a></span></div></footer>${preview||exportEnabled?'':'<script src="/article-reads.js" defer></script>'}${s.individual?'<script src="/cikk-galeria.js" defer></script>':''}${exportEnabled?'<script src="/cikk-instagram.js" defer></script>':''}</body></html>`};
}

function newsCatalog(maps) {
  const catalog = [];
  for (const [edition, map] of Object.entries(maps.editions || {})) {
    if (!/^\d{4}-\d{2}$/.test(edition)) continue;
    const topicNames = new Map();
    for (const line of map.lines || []) {
      for (const stop of line.stops || []) {
        const station = String(stop);
        if (!topicNames.has(station)) topicNames.set(station, []);
        topicNames.get(station).push(oneLine(line.name));
      }
    }
    for (const item of visibleStations(map)) {
      const station = String(item.id ?? '');
      if (!station || station === '.' || station === '..') continue;
      const article = articlePath(edition, item);
      if (item.individual && !article) continue;
      catalog.push({
        edition, station, individual: !!item.individual,
        title: oneLine(item.name),
        date: oneLine(item.date),
        order: item.individual ? String(item.date || edition) : edition + '-' + String(day(item)).padStart(2, '0'),
        topics: item.individual ? [oneLine(item.category)] : topicNames.get(station) || [],
        text: oneLine(real(item.summary)),
        url: item.individual ? article : '/?ho=' + edition + '#m-' + encodeURIComponent(station),
        article, prev: cleanPredecessor(item.prev),
      });
    }
  }
  return catalog;
}

function timelineHtml(maps, edition, station) {
  const items = storyTimeline(newsCatalog(maps), edition, station);
  if (!items.length) return '';
  const list = items.map((item) => {
    const current = item.edition === edition && item.station === station;
    return `<li${current ? ' class="hj-timeline-current"' : ''}>
      <span class="hint">${esc(item.date || item.edition)}</span>
      ${current ? `<strong aria-current="true">${esc(item.title)}</strong><span class="hint">Ezt olvasod</span>` : `<a href="${esc(item.article || item.url)}">${esc(item.title)}</a>`}
    </li>`;
  }).join('');
  return `<section class="hj-timeline" aria-labelledby="hj-timeline-title">
    <h2 id="hj-timeline-title">Mi történt azóta?</h2>
    <ol>${list}</ol>
  </section>`;
}

function searchDocument(maps, query, requestedPage) {
  const q = String(query || '').trim().slice(0, 120);
  const items = findNews(q ? newsCatalog(maps) : [], q);
  const pages = Math.max(1, Math.ceil(items.length / 20));
  const page = Math.min(pages, Math.max(1, Number.parseInt(requestedPage, 10) || 1));
  const url = (target) => '/kereses?' + new URLSearchParams({ q, oldal: String(target) });
  const list = items.slice((page - 1) * 20, page * 20).map((item) => {
    const info = [item.individual ? 'Önálló hír' : 'Térképes hír', item.date || item.edition, ...item.topics].filter(Boolean).join(' · ');
    const excerpt = item.text.length > 200 ? item.text.slice(0, 197).trimEnd() + '…' : item.text;
    return `<li class="card hj-search-result">
      <p class="hint">${esc(info)}</p>
      <h2><a href="${esc(item.url)}">${esc(item.title)}</a></h2>
      ${excerpt ? `<p>${esc(excerpt)}</p>` : ''}
    </li>`;
  }).join('');
  return `<!doctype html>
<html lang="hu"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Keresés · Hírjárat</title><link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/fonts.css">
<link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/egyedi-hirek.css"></head>
<body><header class="top"><div class="wrap"><a class="brand" href="/"><span class="roundel" aria-hidden="true">H</span><b>Hírjárat</b></a><nav class="nav"><a href="/archivum">Archívum</a></nav></div></header>
<main class="wrap page hj-search-page"><h1>Keresés a hírekben</h1>
<form action="/kereses" method="get" role="search" class="hj-search-form">
<label for="news-query">Téma, település vagy kulcsszó</label>
<div><input id="news-query" name="q" type="search" value="${esc(q)}" maxlength="120" required><button class="btn" type="submit">Keresés</button></div>
</form>
${q ? `<p>${items.length ? items.length + ' találat' : 'Nincs találat erre a keresésre.'}</p>` : ''}
${list ? `<ul class="hj-search-results">${list}</ul>` : ''}
${pages > 1 ? `<nav class="hj-search-pages" aria-label="Találati oldalak">${page > 1 ? `<a class="btn ghost" rel="prev" href="${esc(url(page - 1))}">Előző</a>` : ''}<span>${page}. oldal / ${pages}</span>${page < pages ? `<a class="btn ghost" rel="next" href="${esc(url(page + 1))}">Következő</a>` : ''}</nav>` : ''}
</main></body></html>`;
}

function archiveHtml(maps){return Object.entries(maps.editions||{}).sort(([a],[b])=>b.localeCompare(a)).filter(([m,e])=>/^\d{4}-\d{2}$/.test(m)&&visibleStations(e).length).map(([m,e])=>`<li class="card arch"><a class="archlink" href="${visibleStations(e).some(s=>!s.individual)?`/?ho=${m}`:'/?nezet=hirek'}"><h3>${esc(monthLabel(e))} hírei</h3></a><ul class="archstops">${visibleStations(e).sort((a,b)=>day(a)-day(b)).slice(0,5).map(s=>`<li><a href="${esc(articlePath(m,s)||`/?ho=${m}#m-${encodeURIComponent(s.id)}`)}">${esc(oneLine(s.name))}</a></li>`).join('')}</ul></li>`).join('');}
export { articlePath, cardHtml, sitemapXml, newsSitemapXml, articleDocument, archiveHtml, newsCatalog, searchDocument };
