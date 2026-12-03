"""A jogi dokumentumok explicit revíziója és értesítési verziója. Python 3, Git."""
import argparse
import hashlib
import html
import json
import re
import subprocess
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

def fingerprint(source):
    parser = MainText()
    parser.feed(source)
    text = re.sub(r'\s+', ' ', ''.join(parser.parts)).strip()
    if not text: raise SystemExit('A dokumentum main szövege üres.')
    return hashlib.sha256(text.encode('utf-8')).hexdigest()

root = Path(__file__).resolve().parents[1]
public = root / 'public'
titles = {'adatvedelem': 'Adatkezelési tájékoztató', 'feltetelek': 'Felhasználási feltételek'}
p = argparse.ArgumentParser(description=__doc__)
p.add_argument('name', choices=titles)
p.add_argument('--category', choices=('helyesirasi', 'pontositas', 'erdemi'), required=True)
p.add_argument('--revision', required=True, help='Új, egyedi revízió: ÉÉÉÉ-HH-NN.sorszám')
p.add_argument('--effective', help='Érdemi változás hatálybalépése, kötelező érdemi kategóriánál')
p.add_argument('--item', action='append', default=[], help='Érdemi változási pont, ismételhető')
p.add_argument('--note', required=True, help='Az adott revízió rövid leírása')
args = p.parse_args()
if not re.fullmatch(r'\d{4}-\d{2}-\d{2}\.\d+', args.revision):
    p.error('A revízió formátuma ÉÉÉÉ-HH-NN.sorszám.')
if args.category == 'erdemi' and (not args.effective or not args.item or any(not x.strip() for x in args.item)):
    p.error('Érdemi változásnál --effective és legalább egy --item szükséges.')
if args.category != 'erdemi' and (args.effective or args.item):
    p.error('Kisebb javításnál az érdemi értesítés hatálya és összefoglalója nem változhat.')
name = args.name
doc = public / (name + '.html')
manifest = public / 'adatok' / (name + '-valtozas.json')
def committed(path):
    return subprocess.check_output(['git', 'show', 'HEAD:' + path.relative_to(root).as_posix()], cwd=root).decode('utf-8')
old = json.loads(committed(manifest))
change = json.loads(manifest.read_text(encoding='utf-8'))
if change != old:
    p.error('A manifestet ne módosítsd kézzel; előbb commitold vagy állítsd helyre a korábbi revíziót.')
previous = committed(doc)
current = doc.read_text(encoding='utf-8')
old_rev = old.get('revizio', old['verzio'])
if not re.fullmatch(r'\d{4}-\d{2}-\d{2}(?:\.\d+)?', old_rev) or old_rev == args.revision:
    p.error('Érvénytelen vagy már használt revízió.')
if fingerprint(previous) != old['dokumentumLenyomat']:
    p.error('A korábbi dokumentum és a manifest lenyomata eltér.')
if fingerprint(current) == fingerprint(previous):
    p.error('A dokumentum törzsszövege nem változott.')
folder = public / 'jogi-elozmenyek'
folder.mkdir(exist_ok=True)
archive = folder / (name + '-' + old_rev + '.html')
if archive.exists() or (folder / (name + '-' + args.revision + '.html')).exists():
    p.error('Az archivált revízió nem írható felül.')
index = public / 'jogi-elozmenyek.html'
index_text = index.read_text(encoding='utf-8')
marker = '<!-- policy-history:end -->'
if index_text.count(marker) != 1: p.error('Hiányzó archívumjelölő.')
snapshot = re.sub(r'<script\b[^>]*>[\s\S]*?</script>', '', previous, flags=re.I)
snapshot = re.sub(r'<link rel="canonical"[^>]*>', '<meta name="robots" content="noindex">', snapshot, flags=re.I)
notice = '<p class="notice">Archivált változat: ' + html.escape(old_rev) + '. <a href="/' + name + '">Aktuális dokumentum</a> · <a href="/jogi-elozmenyek">Verzióelőzmények</a></p>'
snapshot = re.sub(r'(<main\b[^>]*>)', lambda m: m[0] + '\n  ' + notice, snapshot, count=1)
snapshot = re.sub(r'href="(?!/|https?:|mailto:|#)([^"]+)"', r'href="/\1"', snapshot)
entry = '<li><a href="/jogi-elozmenyek/' + archive.name + '">' + titles[name] + ' – ' + html.escape(old_rev) + '</a></li>'
change.update(revizio=args.revision, kategoria=args.category, megjegyzes=args.note, dokumentumLenyomat=fingerprint(current))
if args.category == 'erdemi':
    change.update(verzio=args.revision, hatalyos=args.effective, valtozasok=args.item)
# Kisebb revíziónál a legutóbbi érdemi változás verziója, hatálya és összefoglalója érintetlen marad.
archive.write_text(snapshot, encoding='utf-8')
index.write_text(index_text.replace(marker, entry + '\n    ' + marker), encoding='utf-8')
manifest.write_text(json.dumps(change, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print('Revízió:', args.revision, '| Értesítési verzió:', change['verzio'])
