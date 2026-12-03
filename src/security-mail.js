// Security service messages: image-free, mobile-friendly Hírjárat identity.
// Event names are internal identifiers from account-security.js, never HTML.
const EVENTS = {
  'Kétlépcsős azonosítás bekapcsolva, új munkatársi belépés': {
    title:'Kétlépcsős védelem bekapcsolva', status:'VÉDELEM AKTÍV', kind:'success',
    intro:'A munkatársi fiókod kétlépcsős azonosítása sikeresen beállításra került. Az új belépés is megtörtént.',
    expected:'Nincs további teendőd, ha te állítottad be. A helyreállítási kódjaidat őrizd biztonságos helyen.'
  },
  'Kétlépcsős azonosítás bekapcsolva': {
    title:'Kétlépcsős védelem bekapcsolva', status:'VÉDELEM AKTÍV', kind:'success',
    intro:'Sikeresen bekapcsoltad a kétlépcsős azonosítást a Hírjárat-fiókodban.',
    expected:'Nincs további teendőd, ha te állítottad be. Őrizd meg a helyreállítási kódokat.'
  },
  'Új munkatársi bejelentkezés': {
    title:'Új bejelentkezés', status:'HITELESÍTÉS SIKERES', kind:'success',
    intro:'A munkatársi fiókodba új, kétlépcsős azonosítással megerősített belépés történt.',
    expected:'Ha te jelentkeztél be, nincs további teendőd.'
  },
  'Többszöri sikertelen kétlépcsős azonosítás': {
    title:'Sikertelen hitelesítési kísérletek', status:'FIGYELMET IGÉNYEL', kind:'warning',
    intro:'Több sikertelen második hitelesítési kísérlet történt. A rendszer átmenetileg korlátozza a további próbálkozásokat.',
    expected:'Ha te próbáltál belépni, várd meg a korlátozás lejártát, és ellenőrizd a hitelesítő alkalmazásod idejét.'
  },
  'Helyreállítási kóddal történt belépés': {
    title:'Belépés helyreállítási kóddal', status:'KÓD FELHASZNÁLVA', kind:'warning',
    intro:'Egy egyszer használatos helyreállítási kódot sikeresen felhasználtak a fiókodba történő belépéshez.',
    expected:'Ha te voltál, a felhasznált kódot már nem használhatod újra. Ellenőrizd, hogy a fennmaradó kódjaid biztonságban vannak.'
  },
  'Hitelesítő alkalmazás lecserélve': {
    title:'Új hitelesítő alkalmazás', status:'BEÁLLÍTÁS MÓDOSULT', kind:'warning',
    intro:'A fiókodhoz tartozó hitelesítő kulcs megváltozott. A korábbi hitelesítő kulcs és helyreállítási kódok érvénytelenné váltak.',
    expected:'Ha te cserélted le a hitelesítőt, őrizd meg az új helyreállítási kódokat.'
  },
  'Új helyreállítási kódok generálva': {
    title:'Új helyreállítási kódok', status:'BEÁLLÍTÁS MÓDOSULT', kind:'warning',
    intro:'Új egyszer használatos helyreállítási kódok készültek. A korábbi kódok már nem érvényesek.',
    expected:'Ha te kezdeményezted a változást, mentsd el az új kódokat biztonságos helyen.'
  },
  'Kétlépcsős azonosítás kikapcsolva': {
    title:'Kétlépcsős védelem kikapcsolva', status:'CSÖKKENT VÉDELEM', kind:'danger',
    intro:'A fiókod kétlépcsős azonosítása kikapcsolásra került, a korábbi munkamenetek megszűntek.',
    expected:'Ha te kapcsoltad ki, javasoljuk, hogy a fiókod védelméhez ismét állítsd be.'
  }
};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const T='role="presentation" cellpadding="0" cellspacing="0" border="0"';
const color={success:'#176B49',warning:'#875000',danger:'#B42318'};
const palette=['#E41F18','#005CA5','#3F9C2C','#EDB800'];
export const securityMailEvents=Object.freeze(Object.keys(EVENTS));
export function securityMailBody(event,{time=Date.now(),device='',test=false}={}){
 const e=Object.hasOwn(EVENTS,event)?EVENTS[event]:{title:'Biztonsági esemény',status:'ELLENŐRIZD A FIÓKOD',kind:'warning',intro:'Biztonsági esemény történt a Hírjárat-fiókodban.',expected:'Ellenőrizd a fiókbiztonsági beállításokat.'};
 const c=color[e.kind],date=new Intl.DateTimeFormat('hu-HU',{timeZone:'Europe/Budapest',year:'numeric',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'}).format(time)+' (magyarországi idő)';
 const url='https://hirjarat.hu/biztonsag.html';
 const subject='Hírjárat · '+e.title;
 const testNote=test?'TESZTÜZENET – mintaértesítés, nem valós biztonsági esemény.':'';
 const unexpected='Ha nem te kezdeményezted, ellenőrizd a munkameneteidet, jelentkeztesd ki az ismeretlen eszközöket, védd a postafiókodat, és kérj segítséget a support@hirjarat.hu címen.';
 const text=[testNote,e.title,e.intro,'Állapot: '+e.status,'Időpont: '+date,device?'Eszköz: '+device:'',e.expected,unexpected,'Fiókbiztonság: '+url,'A Hírjárat soha nem kér e-mailben hitelesítő vagy helyreállítási kódot. Automatikus szolgáltatási értesítés.'].filter(Boolean).join('\n\n');
 const stripe=palette.map(x=>'<td width="25%" height="5" bgcolor="'+x+'" style="background:'+x+';font-size:0;line-height:0">&nbsp;</td>').join('');
 const facts=(label,value)=>'<tr><td style="padding:11px 0 3px;border-top:1px solid #E1DED6;font:700 11px/1.3 Arial,sans-serif;letter-spacing:1.5px;color:#686A70">'+esc(label)+'</td></tr><tr><td style="padding:0 0 11px;font:600 15px/1.45 Arial,sans-serif;color:#16181D;word-break:break-word">'+esc(value)+'</td></tr>';
 const step=(title,body,last)=>'<tr><td width="25" valign="top" style="padding:0 10px 0 0"><table '+T+' width="24"><tr><td align="center"><span style="display:block;width:13px;height:13px;border:3px solid '+c+';border-radius:50%;font-size:0;line-height:0">&nbsp;</span></td></tr>'+(!last?'<tr><td align="center"><table '+T+'><tr><td width="3" height="42" bgcolor="'+c+'" style="background:'+c+';font-size:0">&nbsp;</td></tr></table></td></tr>':'')+'</table></td><td valign="top" style="padding:0 0 19px;font:15px/1.55 Arial,sans-serif;color:#3A3E46"><strong style="display:block;font-size:16px;color:#16181D">'+esc(title)+'</strong>'+esc(body)+'</td></tr>';
 const html='<!doctype html><html lang="hu"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(subject)+'</title></head>'+
 '<body style="margin:0;padding:0;background:#F4F1EA"><table '+T+' width="100%" bgcolor="#F4F1EA" style="background:#F4F1EA"><tr><td align="center" style="padding:20px 10px"><table '+T+' width="100%" bgcolor="#FFFFFF" style="max-width:520px;background:#FFFFFF;border:1px solid #D2CDC3;border-radius:12px;overflow:hidden">'+
 '<tr><td><table '+T+' width="100%"><tr>'+stripe+'</tr></table></td></tr>'+
 '<tr><td style="padding:22px 22px 17px"><table '+T+' width="100%"><tr><td valign="middle"><table '+T+'><tr><td width="32" height="32" align="center" style="border:3px solid #16181D;border-radius:50%;font:900 20px/32px Arial,sans-serif;color:#16181D">H</td><td style="padding-left:9px;font:800 22px/1 Arial,sans-serif;color:#16181D">Hírjárat</td></tr></table></td><td align="right" valign="middle" style="font:700 10px/1.5 Arial,sans-serif;letter-spacing:1px;color:#686A70">FIÓK<br>BIZTONSÁG</td></tr></table></td></tr>'+
 '<tr><td style="padding:0 22px 20px">'+(test?'<p style="border:1px dashed #875000;padding:10px;font:700 13px/1.5 Arial,sans-serif;color:#875000">'+esc(testNote)+'</p>':'')+
 '<table '+T+' width="100%"><tr><td width="4" bgcolor="'+c+'" style="background:'+c+';font-size:0">&nbsp;</td><td style="padding:5px 0 5px 15px"><span style="display:inline-block;border:1px solid '+c+';border-radius:4px;padding:5px 8px;color:'+c+';font:700 10px/1.25 Arial,sans-serif;letter-spacing:1px">'+esc(e.status)+'</span><h1 style="margin:13px 0 9px;font:800 29px/1.12 Arial,sans-serif;letter-spacing:-.7px;color:#16181D">'+esc(e.title)+'</h1><p style="margin:0;font:16px/1.55 Arial,sans-serif;color:#3A3E46">'+esc(e.intro)+'</p></td></tr></table></td></tr>'+
 '<tr><td style="padding:0 22px 23px"><table '+T+' width="100%" style="border:1px solid #D2CDC3;border-radius:8px"><tr><td style="padding:13px 15px 3px"><p style="margin:0 0 12px;font:800 11px/1.3 Arial,sans-serif;letter-spacing:1.6px;color:#005CA5">ESEMÉNYADATLAP</p><table '+T+' width="100%">'+facts('IDŐPONT',date)+(device?facts('ESZKÖZ / BÖNGÉSZŐ',device):'')+'</table></td></tr></table></td></tr>'+
 '<tr><td style="padding:0 22px"><table '+T+' width="100%">'+step('Ha te voltál',e.expected,false)+step('Ha nem te voltál',unexpected,true)+'</table></td></tr>'+
 '<tr><td style="padding:0 22px 24px"><table '+T+' width="100%"><tr><td bgcolor="#005CA5" align="center" style="background:#005CA5;border-radius:7px"><a href="'+url+'" style="display:block;padding:15px 8px;font:700 16px/1.2 Arial,sans-serif;text-decoration:none;color:#FFFFFF">Fiókbiztonság megnyitása &#8594;</a></td></tr></table><p style="margin:9px 0 0;text-align:center;font:12px/1.4 Arial,sans-serif;color:#686A70">'+url+'</p></td></tr>'+
 '<tr><td style="padding:16px 22px;border-top:1px solid #E1DED6;font:13px/1.55 Arial,sans-serif;color:#5A5E66"><strong style="color:#16181D">Biztonsági emlékeztető</strong><br>A Hírjárat soha nem kér e-mailben hitelesítő vagy helyreállítási kódot.</td></tr><tr><td style="padding:12px 22px 20px;border-top:1px solid #E1DED6;font:12px/1.5 Arial,sans-serif;color:#5A5E66">Automatikus szolgáltatási értesítés · <a href="mailto:support@hirjarat.hu" style="color:#005CA5">support@hirjarat.hu</a><br><a href="https://hirjarat.hu" style="color:#5A5E66">hirjarat.hu</a></td></tr></table></td></tr></table></body></html>';
 return {subject,text,html};
}
