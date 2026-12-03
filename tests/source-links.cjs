const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function h(tag, cls, text = '') {
  return { tag, className: cls, children: [], textContent: text,
    appendChild(child) { this.children.push(child); },
  };
}
const script = fs.readFileSync(require('node:path').join(__dirname, '../public/terkep.js'), 'utf8');
const context = { h, URL, document: { createTextNode: text => h('#text', null, text) } };
vm.createContext(context);
vm.runInContext(script.slice(script.indexOf('function sourceLine('), script.indexOf('\nfunction render(')), context);
const textOf = node => node.textContent + node.children.map(textOf).join('');
for (const [source, expected] of [
  ['https://example.com/a', 'example.com'],
  ['Reuters https://example.com/a?x=1&y=2 https://example.org/b\nMásik forrás', 'Reuters example.com example.org\nMásik forrás'],
  ['https://example.com/' + 'a'.repeat(500), 'example.com'],
  ['javascript:alert(1) <img src=x onerror=alert(1)>', 'javascript:alert(1) <img src=x onerror=alert(1)>'],
  ['https:// <script>alert(1)</script>', 'https:// <script>alert(1)</script>'],
]) {
  const line = context.sourceLine(source);
  assert.equal(textOf(line), 'Forrás: ' + expected);
  for (const link of line.children.filter(node => node.tag === 'a')) {
    assert.match(new URL(link.href).protocol, /^https?:$/);
    assert.equal(link.title, link.href);
    assert.ok(source.includes(link.href), 'A teljes eredeti URL marad a hivatkozás célja');
  }
}
const multi = context.sourceLine('https://example.com/a https://example.org/b');
assert.equal(multi.children.filter(node => node.tag === 'a').length, 2);
assert.equal(context.sourceLine('https://').children.filter(node => node.tag === 'a').length, 0);
console.log('Source links: compact labels, full original URLs, multiple sources and unsafe input checks passed.');
