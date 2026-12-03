// Rights records are editorial declarations, not an automatic copyright verification.
(function(){
'use strict';
const options=[['','Válassz jogosultságot…'],['own','Saját készítésű kép'],['permission','Kifejezett felhasználási engedély (pl. e-mailben)'],['cc0','CC0 1.0'],['pd','Közkincs'],['ccby','CC BY 4.0'],['ccbysa','CC BY-SA 4.0'],['other','Egyéb ellenőrzött licenc']];
const links={cc0:'https://creativecommons.org/publicdomain/zero/1.0/',ccby:'https://creativecommons.org/licenses/by/4.0/',ccbysa:'https://creativecommons.org/licenses/by-sa/4.0/'};
const el=(tag,t)=>{const e=document.createElement(tag);if(t)e.textContent=t;return e};
function safeUrl(s){try{const u=new URL(s);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password}catch{return false}}
function issues(r,credit){
 const errors=[],type=r?.license;
 if(!options.slice(1).some(x=>x[0]===type))errors.push('Válassz felhasználási jogosultságot.');
 if(!credit?.trim())errors.push('Add meg a kép nyilvános forrását / szerzőjét.');
 if(type!=='own'&&!safeUrl(r?.sourceUrl))errors.push('Adj meg érvényes eredeti forrás URL-t.');
 if(type==='other'&&!safeUrl(r?.licenseUrl))errors.push('Adj meg érvényes licenc URL-t, vagy írásos engedély esetén válaszd a Kifejezett felhasználási engedély kategóriát.');
 if(type==='permission'&&r?.licenseUrl?.trim()&&!safeUrl(r.licenseUrl))errors.push('A nyilvános engedély URL-je opcionális: töröld, vagy adj meg érvényes URL-t.');
 if(type==='permission'&&!r?.proof?.trim()&&!/^[a-f0-9-]{36}$/.test(r?.proofFile||''))errors.push('Add meg a belső engedély adatait, vagy csatolj igazoló dokumentumot.');
 if(['other','pd'].includes(type)&&!r?.proof?.trim())errors.push('Add meg a belső igazolás adatait.');
 if(r?.confirmed!==true)errors.push('Pipáld be a felhasználási nyilatkozatot az adatok ellenőrzése után.');
 return errors;
}
function ready(r,credit){return issues(r,credit).length===0}
window.HJImageRights={
 ready,issues,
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
  const attachment=el('div'),attachmentState=el('p'),download=el('a','Igazolás letöltése'),remove=el('button','Csatolás eltávolítása'),file=el('input'),labelFile=el('label','Igazoló dokumentum (PDF, EML, PNG, JPEG; legfeljebb 1 MB)');
  file.type='file';file.accept='.pdf,.eml,.png,.jpg,.jpeg';labelFile.append(file);
  remove.type='button';remove.className='btn ghost';download.rel='noopener';download.download='';
  attachment.append(labelFile,attachmentState,download,remove);fields.append(attachment);
  const proofRoot='/api/admin/individual-news/proof';
  function attachmentView(){download.hidden=remove.hidden=!r.proofFile;if(r.proofFile)download.href=proofRoot+'/'+encodeURIComponent(r.proofFile);attachmentState.textContent=r.proofFile?'Igazolás csatolva. Csak jogosult szerkesztők férhetnek hozzá.':'Nincs dokumentum csatolva. Csak a szükséges, lehetőleg kitakart adatokat tartalmazó igazolást töltsd fel.';}
  file.addEventListener('change',async()=>{
   const f=file.files[0];if(!f)return;if(f.size>1000000){attachmentState.textContent='Legfeljebb 1 MB lehet egy igazolás.';file.value='';return}
   file.disabled=remove.disabled=true;
   try{const response=await fetch(proofRoot,{method:'POST',credentials:'same-origin',headers:{'content-type':'application/octet-stream','x-proof-name':encodeURIComponent(f.name)},body:f});const data=await response.json();if(!response.ok)throw Error(data.error||'Nem sikerült feltölteni.');r.proofFile=data.id;reset();change();attachmentView()}
   catch(e){attachmentState.textContent=e.message}
   finally{file.disabled=remove.disabled=false;file.value=''}
  });
  remove.addEventListener('click',()=>{if(!confirm('Eltávolítod a csatolást ebből a képadatlapból? A fájl a nyilvántartásban megmarad, amíg külön nem törlöd.'))return;delete r.proofFile;reset();change();attachmentView()});
  attachmentView();
  const checkLabel=el('label'),check=el('input');check.type='checkbox';check.checked=r.confirmed===true;
  checkLabel.className='hj-rights-check';checkLabel.append(check,el('span','Ellenőriztem, hogy jogosult vagyok a kép közzétételére és az alkalmazott módosításokra.'));fields.append(checkLabel);
  const feedback=el('ul');feedback.className='hint';feedback.setAttribute('aria-live','polite');fields.append(feedback);
  function update(){const errors=issues(r,credit());heading.textContent='Képfelhasználási adatok · '+(!errors.length?'Nyilatkozat teljes':'Ellenőrizendő');heading.dataset.complete=String(!errors.length);feedback.replaceChildren(...errors.map(message=>el('li',message)));feedback.hidden=!errors.length;}
  function reset(){r.confirmed=false;check.checked=false;update()}
  function sync(){
   const type=r.license||'';
   license.input.readOnly=!!links[type];if(links[type]){r.licenseUrl=links[type];license.input.value=r.licenseUrl}
   source.label.hidden=type==='own';proof.label.hidden=type==='own';
   license.input.placeholder=type==='permission'?'Opcionális – e-mailes engedélynél üresen hagyható':'';
   guidance.textContent=type==='own'?'Add meg a fotós nevét a kép forrása mezőben.':type==='permission'?'E-mailben kapott vagy egyéb írásos engedélynél nem kötelező a licenc URL-je. Add meg a belső igazolás adatait vagy csatold az engedélyt.':type==='ccby'||type==='ccbysa'?'A pontos szerzőt, eredeti adatlapot, licencet és módosításokat tüntesd fel. CC BY-SA esetén a vonatkozó továbbadási feltételeket is ellenőrizd.':type==='pd'?'Rögzítsd, mi alapján közkincs a kép.':type==='other'?'Ellenőrizd az egyedi licenc minden feltételét, és add meg a licenc linkjét, valamint a belső igazolást.':'A konkrét kép felhasználási feltételeit ellenőrizd.';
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
