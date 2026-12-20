"""What packages.json says of one package folder: its version, licence, route and unpacked archive. Without one, every folder.

A package listed in two versions has the folder `<name>` for the older and `<name>-<major>` for the newer.
"""
import json, os, sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rows = {}
for p in json.load(open(os.path.join(HERE, 'packages.json'))):
    n = p['name'].lstrip('@').replace('/', '-')
    at = os.path.join(n + '-' + p['version'])
    inner = os.path.join(HERE, 'tmp/archives', at)
    inside = [x for x in sorted(os.listdir(inner)) if os.path.isdir(os.path.join(inner, x))] if os.path.isdir(inner) else ['package']
    rows[n if n not in rows else n + '-' + p['version'].split('.')[0]] = (p['version'], p['licence'].replace(' ', '-'), 'typed' if p.get('typescript') else 'untyped', os.path.join(at, inside[0]))
print('\n'.join(sorted(rows)) if len(sys.argv) < 2 else ' '.join(rows.get(sys.argv[1], ())))
