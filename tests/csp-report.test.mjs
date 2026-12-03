import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {receiveCspReport} from '../src/csp-report.js';
import worker from '../src/index.js';

const endpoint = 'https://hirjarat.hu/api/security/csp-report';
const payload = {'csp-report': {'document-uri':'https://hirjarat.hu/hirek/private?token=secret',
  'effective-directive':'style-src-attr', 'blocked-uri':'https://example.com/private?email=secret',
  disposition:'report', 'script-sample':'secret'}};
const request = (body, type='application/csp-report') => new Request(endpoint,{method:'POST',headers:{'content-type':type},body});
test('CSP reports are bounded and anonymised', async () => {
  const logs = [];
  const log = (...args) => logs.push(args);
  assert.equal((await receiveCspReport(request(JSON.stringify(payload)),log)).status,204);
  assert.deepEqual(logs,[['csp-violation',{directive:'style-src-attr',disposition:'report',page:'article',blocked:'external'}]]);
  assert.equal((await receiveCspReport(request('x'.repeat(8193)),log)).status,413);
  assert.equal((await receiveCspReport(request('{}'),log)).status,400);
  assert.equal((await receiveCspReport(request('{}','text/plain'),log)).status,415);
  assert.equal((await receiveCspReport(new Request(endpoint),log)).status,405);
  assert.equal((await receiveCspReport(request(JSON.stringify({'csp-report':{...payload['csp-report'],'document-uri':'https://evil.example/'}})),log)).status,400);
  assert.equal(logs.length,1);
});
test('report endpoint is routed before database access', async () => {
  assert.equal((await worker.fetch(request('{}'),{})).status,400);
});
test('CSP configuration is consistent and inline style blocks are externalised', () => {
  const headers=fs.readFileSync(new URL('../public/_headers',import.meta.url),'utf8');
  const index=fs.readFileSync(new URL('../src/index.js',import.meta.url),'utf8');
  const csp=headers.match(/Content-Security-Policy: (.+)/)[1];
  const report=headers.match(/Content-Security-Policy-Report-Only: (.+)/)[1];
  assert.ok(index.includes(csp));assert.ok(index.includes(report));
  assert.match(csp,/style-src-elem 'self'/);
  assert.match(csp,/object-src 'none'/);
  assert.match(report,/style-src-attr 'none'/);
  for(const name of ['404','szerkeszto']){
    const html=fs.readFileSync(new URL('../public/'+name+'.html',import.meta.url),'utf8');
    assert.doesNotMatch(html,/<style[\s>]/i);
    for(const match of html.matchAll(/href="\/(.*-inline-\d+\.css)"/g))assert.ok(fs.existsSync(new URL('../public/'+match[1],import.meta.url)));
  }
});
