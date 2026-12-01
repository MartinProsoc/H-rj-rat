// Public SEO views; only published editions supplied by loadMaps(env, false).
function esc(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

function real(value){const s=String(value??'').trim();return s&&!s.includes('[')?s:'';}

function oneLine(value){return String(value??'').replace(/\s+/g,' ').trim();}

function visibleStations(edition){return (edition?.stations||[]).filter(s=>!s.draft&&oneLine(s.name));}

function articlePath(month,station){const id=String(station?.id??'');return /^\d{4}-\d{2}$/.test(month)&&id&&id!=='.'&&id!=='..'&&real(station.summary)?`/hirek/${month}/${encodeURIComponent(id)}`:'';}

function monthLabel(edition){return `${edition.year}. ${String(edition.month||'').toLowerCase()}`;}

function day(station){const m=String(station.date||'').match(/(\d+)\.?\s*$/);return m?Number(m[1]):99;}

function sourceHtml(source){return real(source).split(/(https?:\/\/[^\s<>"']+)/gi).map((part,i)=>{if(i%2){try{const u=new URL(part);if(u.protocol==='https:'||u.protocol==='http:')return `<a href="${esc(part)}">${esc(part)}</a>`;}catch{}}return esc(part);}).join('');}

function cardHtml(month,edition){return visibleStations(edition).sort((a,b)=>day(a)-day(b)).map(s=>{const path=articlePath(month,s),summary=real(s.summary),source=real(s.source);return `<article class="card" id="m-${esc(s.id)}">${s.date?`<p class="date">${esc(s.date)}</p>`:''}<h3>${esc(oneLine(s.name))}</h3>${summary?`<p>${esc(summary)}</p>`:''}${source?`<p class="src">Forrás: ${sourceHtml(source)}</p>`:''}${path?`<p><a class="more" href="${esc(path)}">A hír önálló oldala →</a></p>`:''}</article>`;}).join('');}

function sitemapXml(maps,origin){const urls=['/','/archivum','/rolunk','/adatvedelem','/feltetelek'];for(const [month,ed] of Object.entries(maps.editions||{}).sort()){const stations=visibleStations(ed);if(!/^\d{4}-\d{2}$/.test(month)||!stations.length)continue;urls.push(`/?ho=${month}`);for(const s of stations){const p=articlePath(month,s);if(p)urls.push(p);}}return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+[...new Set(urls)].map(p=>`  <url><loc>${esc(origin+p)}</loc></url>`).join('\n')+'\n</urlset>\n';}

function articleDocument(maps,path,origin){
  const match=path.match(/^\/hirek\/(\d{4}-\d{2})\/([^/]+)$/);if(!match)return null;
  let id;try{id=decodeURIComponent(match[2]);}catch{return null;}
  const month=match[1],ed=maps.editions?.[month],s=visibleStations(ed).find(x=>String(x.id)===id);
  if(!s||!articlePath(month,s))return null;
  const canonical=origin+articlePath(month,s),name=oneLine(s.name),summary=real(s.summary),description=oneLine(summary).slice(0,200),title=`${name} – ${monthLabel(ed)} | Hírjárat`;
  const source=real(s.source),mapUrl=`/?ho=${month}#m-${encodeURIComponent(id)}`;
  const schema={'@context':'https://schema.org','@type':'Article',headline:name,description:oneLine(summary),articleBody:summary,inLanguage:'hu',mainEntityOfPage:canonical,publisher:{'@type':'Organization',name:'Hírjárat',url:origin+'/',logo:{'@type':'ImageObject',url:origin+'/apple-touch-icon.png'}}};
  const json=JSON.stringify(schema).replace(/</g,'\\u003c');
  const related=visibleStations(ed).filter(x=>x!==s&&articlePath(month,x)).slice(0,5).map(x=>`<li><a href="${esc(articlePath(month,x))}">${esc(oneLine(x.name))}</a></li>`).join('');
  return {canonical,html:`<!doctype html>
<html lang="hu"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="article"><meta property="og:site_name" content="Hírjárat"><meta property="og:locale" content="hu_HU"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${esc(canonical)}"><meta name="twitter:card" content="summary">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/fonts.css"><link rel="stylesheet" href="/style.css"><script type="application/ld+json">${json}</script></head>
<body><header class="top"><div class="wrap"><a class="brand" href="/"><span class="roundel" aria-hidden="true">H</span><b>Hírjárat</b></a><nav class="nav"><a href="/">Hírtérkép</a><a href="/archivum">Archívum</a><a href="/rolunk">Rólunk</a></nav></div></header>
<main class="wrap page"><p class="eyebrow">Hírösszefoglaló · ${esc(monthLabel(ed))}</p><article class="card"><h1>${esc(name)}</h1>${s.date?`<p class="date">Az esemény dátuma: ${esc(s.date)}</p>`:''}<p>${esc(summary)}</p>${source?`<p class="src">Forrás: ${sourceHtml(source)}</p>`:''}<p><a class="btn" href="${esc(mapUrl)}">Megnyitás a hírtérképen →</a></p></article>${related?`<section class="stops"><h2>További hírek ebből a hónapból</h2><ul>${related}</ul></section>`:''}<p><a href="/archivum">Összes havi hír</a></p></main>
<footer class="foot"><div class="wrap"><span>Hírjárat</span><span><a href="/rolunk#impresszum">Kapcsolat</a> · <a href="/adatvedelem">Adatvédelem</a> · <a href="/feltetelek">Feltételek</a></span></div></footer></body></html>`};
}

function archiveHtml(maps){return Object.entries(maps.editions||{}).sort(([a],[b])=>b.localeCompare(a)).filter(([m,e])=>/^\d{4}-\d{2}$/.test(m)&&visibleStations(e).length).map(([m,e])=>`<li class="card arch"><a class="archlink" href="/?ho=${m}"><h3>${esc(monthLabel(e))} hírei</h3></a><ul class="archstops">${visibleStations(e).sort((a,b)=>day(a)-day(b)).slice(0,5).map(s=>`<li><a href="${esc(articlePath(m,s)||`/?ho=${m}#m-${encodeURIComponent(s.id)}`)}">${esc(oneLine(s.name))}</a></li>`).join('')}</ul></li>`).join('');}
export { articlePath, cardHtml, sitemapXml, articleDocument, archiveHtml };
