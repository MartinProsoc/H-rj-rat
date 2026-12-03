import test from 'node:test';
import assert from 'node:assert/strict';
import {securityMailBody,securityMailEvents} from '../src/security-mail.js';
test('every security event has its own complete email, plain-text fallback and safe link',()=>{
 for(const event of securityMailEvents){
  const m=securityMailBody(event,{time:Date.UTC(2026,11,3,9,10),device:'Android · Chrome'});
  assert.ok(m.subject.startsWith('Hírjárat · '));
  for(const fragment of ['ESEMÉNYADATLAP','Android · Chrome','10:10','Ha te voltál','Ha nem te voltál','https://hirjarat.hu/biztonsag.html','support@hirjarat.hu'])assert.ok(m.html.includes(fragment),fragment);
  for(const fragment of ['Android · Chrome','10:10','https://hirjarat.hu/biztonsag.html','support@hirjarat.hu','soha nem kér'])assert.ok(m.text.includes(fragment),fragment);
  assert.ok(!/<(?:img|script|iframe|form)\b/i.test(m.html));
 }
 assert.equal(securityMailEvents.length,8);
});
test('success, warning and reduced protection have distinct, truthful labels',()=>{
 assert.ok(securityMailBody('Új munkatársi bejelentkezés').html.includes('HITELESÍTÉS SIKERES'));
 assert.ok(securityMailBody('Többszöri sikertelen kétlépcsős azonosítás').html.includes('FIGYELMET IGÉNYEL'));
 assert.ok(securityMailBody('Kétlépcsős azonosítás kikapcsolva').html.includes('CSÖKKENT VÉDELEM'));
});
test('test email is unambiguously labeled, dynamic text is escaped',()=>{
 const m=securityMailBody('Új munkatársi bejelentkezés',{device:'<img src=x onerror=alert(1)>',test:true});
 assert.ok(m.html.includes('TESZTÜZENET'));assert.ok(m.text.includes('TESZTÜZENET'));
 assert.ok(m.html.includes('&lt;img'));assert.ok(!m.html.includes('<img'));
 const unknown=securityMailBody('<script>');
 assert.ok(!unknown.html.includes('<script>'));assert.equal(unknown.subject,'Hírjárat · Biztonsági esemény');
});
