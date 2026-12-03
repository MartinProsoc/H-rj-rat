const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const script = fs.readFileSync(require('node:path').join(__dirname, '../public/tajekoztato.js'), 'utf8');
async function visit(storage, options = {}) {
  const dialogs = [];
  function element(tag) {
    return { tag, children: [], handlers: {}, isConnected: true,
      append(...nodes) { this.children.push(...nodes); },
      appendChild(node) { this.children.push(node); },
      setAttribute() {}, addEventListener(name, fn) { this.handlers[name] = fn; },
      showModal() { dialogs.push(this); }, close() { this.handlers.close(); },
      remove() {}, focus() {},
    };
  }
  const context = {
    location: { pathname: options.path || '/' },
    localStorage: {
      getItem: key => { if(options.blockStorage) throw Error(); return storage[key]; },
      removeItem: key => { delete storage[key]; },
      setItem: (key, value) => { if(options.blockStorage) throw Error(); storage[key] = value; },
    },
    document: { activeElement: element('a'), body: element('body'), createElement: element },
    DOMParser: class { parseFromString(text) { return { querySelector: () => options.empty ? null : { textContent: text } }; } },
    crypto: require('node:crypto').webcrypto, TextEncoder, Uint8Array,
    fetch: async path => {
      if(path.startsWith('/adatok/')) {
        const docPath=path.includes('adatvedelem')?'/adatvedelem.html':'/feltetelek.html';
        const text=docPath+(options.change&&docPath.includes('feltetelek')?' updated':'');
        const digest=require('node:crypto').createHash('sha256').update(text).digest('hex');
        return {ok:!options.failSummary,json:async()=>({verzio:options.material&&docPath.includes('feltetelek')?'2':'1',revizio:options.change?'1.2':'1.1',dokumentumLenyomat:options.stale?'old':digest,valtozasok:options.items||[]})};
      }
      return {ok:!options.fail,text:async()=>path+(options.change&&path.includes('feltetelek')?' updated':'')};
    },
  };
  vm.runInNewContext(script, context);
  // SHA-256 resolves asynchronously through WebCrypto.
  for(let i=0;i<30;i++) { await new Promise(resolve => setTimeout(resolve, 5)); }
  return dialogs;
}
(async () => {
  const storage = {};
  let dialogs = await visit(storage);
  assert.equal(dialogs.length, 1);
  assert.deepEqual(storage, {}, 'Opening alone must not acknowledge the notice');
  assert.equal(dialogs[0].children[2].children.length, 2);
  dialogs[0].close();
  assert.equal((await visit(storage)).length, 0);
  assert.equal((await visit(storage, { change: true })).length, 0, 'Minor text edits must not trigger notices');
  dialogs = await visit(storage, { change: true, material: true });
  assert.equal(dialogs.length, 1);
  assert.equal(dialogs[0].children[2].children.length, 1);
  assert.match(dialogs[0].children[0].textContent, /Változtak/);
  dialogs[0].close();
  assert.equal((await visit(storage, { change: true, material: true })).length, 0);
  assert.equal((await visit({}, { fail: true })).length, 0);
  assert.equal((await visit({}, { empty: true })).length, 0);
  assert.equal((await visit({}, { path: '/adatvedelem' })).length, 0);
  dialogs = await visit({}, { blockStorage: true });
  assert.equal(dialogs.length, 1);
  assert.doesNotThrow(() => dialogs[0].close());
  dialogs = await visit({}, { items: ['Kézzel írt összefoglaló', '<img src=x onerror=alert(1)>'] });
  assert.equal(dialogs[0].children[2].children[0].children[2].children[0].textContent,'Kézzel írt összefoglaló');
  assert.equal(dialogs[0].children[2].children[0].children[2].children[1].textContent,'<img src=x onerror=alert(1)>');
  assert.equal((await visit({}, { items:['Elavult'], stale:true }))[0].children[2].children[0].children.length,1);
  assert.equal((await visit({}, { failSummary:true } )).length,0,'Missing manifest cannot establish a notification version');
  console.log('Policy notice: first visit, dismissal, minor edit, material version, unchanged version, legal pages and failure cases passed.');
})();
