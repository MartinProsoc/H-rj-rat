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
      setItem: (key, value) => { if(options.blockStorage) throw Error(); storage[key] = value; },
    },
    document: { activeElement: element('a'), body: element('body'), createElement: element },
    DOMParser: class { parseFromString(text) { return { querySelector: () => options.empty ? null : { textContent: text } }; } },
    crypto: require('node:crypto').webcrypto, TextEncoder, Uint8Array,
    fetch: async path => ({ ok: !options.fail, text: async () => path + (options.change && path.includes('feltetelek') ? ' updated' : '') }),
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
  dialogs = await visit(storage, { change: true });
  assert.equal(dialogs.length, 1);
  assert.equal(dialogs[0].children[2].children.length, 1);
  assert.match(dialogs[0].children[0].textContent, /Változtak/);
  dialogs[0].close();
  assert.equal((await visit(storage, { change: true })).length, 0);
  assert.equal((await visit({}, { fail: true })).length, 0);
  assert.equal((await visit({}, { empty: true })).length, 0);
  assert.equal((await visit({}, { path: '/adatvedelem' })).length, 0);
  dialogs = await visit({}, { blockStorage: true });
  assert.equal(dialogs.length, 1);
  assert.doesNotThrow(() => dialogs[0].close());
  console.log('Policy notice: first visit, dismissal, changed version, unchanged version, legal pages and failure cases passed.');
})();
