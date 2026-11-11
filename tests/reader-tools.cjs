const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'../public',name),'utf8');
const storage={};
function reader(){const context={window:{},HJMap:{},localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v}};vm.runInNewContext(read('olvaso.js'),context);return context.window.HJReader;}
let tools=reader();assert.equal(tools.newStations('2026-10',['a']).length,0);
tools=reader();assert.deepEqual(Array.from(tools.newStations('2026-10',['a','b'])),['b']);
assert.deepEqual(Array.from(tools.newStations('2026-10',['a','b'])),['b'],'Badge remains during same visit');
assert.equal(reader().newStations('2026-10',['a','b']).length,0);
assert.equal(reader().newStations('2026-11',['c']).length,0);
const policy=read('tajekoztato.js'),start=policy.indexOf('function changeExcerpts('),end=policy.indexOf('\nPromise.all',start);
const context={};vm.runInNewContext(policy.slice(start,end),context);
assert.deepEqual(Array.from(context.changeExcerpts('Korábban ez volt.','Korábban ez volt. Mostantól új tájékoztató van.')),['Mostantól új tájékoztató van.']);
assert.match(context.changeExcerpts('Ezt töröltük.','')[0],/törlődött/);
assert.ok(context.changeExcerpts('', 'x'.repeat(400))[0].length<=241);
console.log('Reader tools: new IDs, repeated visits, edition isolation and change excerpts passed.');
