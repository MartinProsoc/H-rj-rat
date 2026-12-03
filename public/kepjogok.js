// Rights records are editorial declarations, not an automatic copyright verification.
(function(){
'use strict';
const options=[['','Válassz jogosultságot…'],['own','Saját készítésű kép'],['permission','Kifejezett felhasználási engedély'],['cc0','CC0 1.0'],['pd','Közkincs'],['ccby','CC BY 4.0'],['ccbysa','CC BY-SA 4.0'],['other','Egyéb ellenőrzött licenc']];
const links={cc0:'https://creativecommons.org/publicdomain/zero/1.0/',ccby:'https://creativecommons.org/licenses/by/4.0/',ccbysa:'https://creativecommons.org/licenses/by-sa/4.0/'};
const el=(tag,t)=>{const e=document.createElement(tag);if(t)e.textContent=t;return e};
function safeUrl(s){try{const u=new URL(s);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password}catch{return false}}
function ready(r,credit){return !!(r&&options.slice(1).some(x=>x[0]===r.license)&&r.confirmed&&credit?.trim()&&(r.license==='own'||safeUrl(r.sourceUrl))&&(!['permission','other','pd'].includes(r.license)||r.proof?.trim())&&(r.license!=='other'||safeUrl(r.licenseUrl)))}
window.HJImageRights={
 ready,
 panel(r,credit,change){
  const box=el('details');box.className='hj-rights';
  const heading=el('summary');box.append(heading);
  const fields=el('div');fields.className='hj-rights-fields';box.append(fields);
  const hint=el('p','A forrás megnevezése nem helyettesíti a felhasználási engedélyt. Ellenőrizd a konkrét képet, az átméretezést, a tömörítést, a kártyán történő vágást és a webes megosztást is.');hint.className='hint';fields.append(hint);
  const guidance=el('p');guidance.className='hint';
  const label=el('label','Felhasználási jogosultság'),select=el('select');
  for(const [key,name] of options)select.add(new Option(name,key));
  select.value=r.license||'';label.append(select);fields.append(label,guidance);
  function field(name,key,max,area=false){
   const label=el('label',name),input=el(area?'textarea':'input');input.maxLength=max;input.value=r[key]||'';
   if(area)input.rows=3;
   input.addEventListener('input',()=>{r[key]=input.value;reset();change()});label.append(input);fields.append(label);return {label,input};
  }
  field('Jogosult / engedélyt adó szervezet (belső adat)', 'holder',300);
  const source=field('Eredeti kép adatlapja / forrás URL-je', 'sourceUrl',2000);
  const license=field('Licenc vagy nyilvános engedély URL-je','licenseUrl',2000);
  const changes=field('Módosítások (pl. vágás, színkorrekció)','changes',300);
  const proof=field('Belső igazolás / engedély adatai (nem nyilvános)','proof',1000,true);
  proof.input.placeholder='Pl. engedély dátuma, archivált licencoldal helye, feltételek';
  const checkLabel=el('label'),check=el('input');check.type='checkbox';check.checked=r.confirmed===true;
  checkLabel.className='hj-rights-check';checkLabel.append(check,el('span','Ellenőriztem, hogy jogosult vagyok a kép közzétételére és az alkalmazott módosításokra.'));fields.append(checkLabel);
  function update(){heading.textContent='Képfelhasználási adatok · '+(ready(r,credit())?'Nyilatkozat teljes':'Ellenőrizendő');heading.dataset.complete=String(ready(r,credit()))}
  function reset(){r.confirmed=false;check.checked=false;update()}
  function sync(){
   const type=r.license||'';
   license.input.readOnly=!!links[type];if(links[type]){r.licenseUrl=links[type];license.input.value=r.licenseUrl}
   source.label.hidden=type==='own';proof.label.hidden=type==='own';
   guidance.textContent=type==='own'?'Add meg a fotós nevét a kép forrása mezőben.':type==='permission'?'Őrizd meg az engedélyt, és rögzítsd annak adatait a belső mezőben.':type==='ccby'||type==='ccbysa'?'A pontos szerzőt, eredeti adatlapot, licencet és módosításokat tüntesd fel. CC BY-SA esetén a vonatkozó továbbadási feltételeket is ellenőrizd.':type==='pd'?'Rögzítsd, mi alapján közkincs a kép.':type==='other'?'Ellenőrizd az egyedi licenc minden feltételét, és add meg a licenc linkjét, valamint a belső igazolást.':'A konkrét kép felhasználási feltételeit ellenőrizd.';
   update();
  }
  select.addEventListener('change',()=>{r.license=select.value;r.licenseUrl=links[r.license]||'';license.input.value=r.licenseUrl;reset();sync();change()});
  check.addEventListener('change',()=>{r.confirmed=check.checked;update();change()});
  box.refresh=()=>update();box.invalidate=()=>{reset();change()};
  sync();box.open=!ready(r,credit());
  return box;
 }
};
})();
