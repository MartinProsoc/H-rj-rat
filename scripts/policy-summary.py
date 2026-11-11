"""A kézzel megírt összefoglalót a jelenlegi dokumentumhoz köti. Python 3, külső csomag nélkül."""
import hashlib
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

class MainText(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.inside = False
        self.parts = []
    def handle_starttag(self, tag, attrs):
        if tag == 'main': self.inside = True
    def handle_endtag(self, tag):
        if tag == 'main': self.inside = False
    def handle_data(self, data):
        if self.inside: self.parts.append(data)

root = Path(__file__).resolve().parents[1] / 'public'
if len(sys.argv) != 2 or sys.argv[1] not in ('adatvedelem', 'feltetelek'):
    raise SystemExit('Használat: python scripts/policy-summary.py adatvedelem|feltetelek')
name = sys.argv[1]
parser = MainText()
parser.feed((root / (name + '.html')).read_text(encoding='utf-8'))
text = re.sub(r'\s+', ' ', ''.join(parser.parts)).strip()
if not text: raise SystemExit('A dokumentum main szövege üres.')
manifest = root / 'adatok' / (name + '-valtozas.json')
change = json.loads(manifest.read_text(encoding='utf-8'))
if not change.get('valtozasok'): raise SystemExit('Előbb írd meg a valtozasok listát.')
change['dokumentumLenyomat'] = hashlib.sha256(text.encode('utf-8')).hexdigest()
manifest.write_text(json.dumps(change, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print('Az összefoglaló a jelenlegi dokumentumhoz kötve:', name)
