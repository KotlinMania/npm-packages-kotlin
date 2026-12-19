"""Fetch every package in packages.json, check it, and lay out its TypeScript source.

usage: fetch.py [--into folder] [package ...]

Each npm archive is checked against the integrity hash in the list, and each git source must be at the commit in the
list. Nothing that was fetched is run. Archives go to <folder>/archives, sources to <folder>/upstream/<package>/src, and
the type declarations that only the TypeScript checker reads to <folder>/types.
"""
import argparse, base64, concurrent.futures as cf, hashlib, io, json, os, shutil, subprocess, sys, tarfile, urllib.request

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def folder(name):
    return name.lstrip('@').replace('/', '-')


def archive(p, into):
    """The unpacked archive's own top folder, after its hash is checked."""
    d = os.path.join(into, 'archives', folder(p['name']) + '-' + p['version'])
    if not os.path.isdir(d):
        with urllib.request.urlopen(p['resolved'], timeout=60) as r:
            data = r.read()
        algorithm, want = p['integrity'].split()[0].split('-', 1)
        if base64.b64encode(hashlib.new(algorithm, data).digest()).decode() != want:
            raise ValueError('hash mismatch')
        with tarfile.open(fileobj=io.BytesIO(data)) as t:
            t.extractall(d + '.part', filter='data')
        os.rename(d + '.part', d)
    return os.path.join(d, os.listdir(d)[0])


def git(p, into):
    """The folder the list names, at the commit the list names."""
    t = p['typescript']
    d = os.path.join(into, 'git', folder(p['name']) + '-' + p['version'])
    run = lambda *a: subprocess.run(['git', '-c', 'core.hooksPath=/dev/null', '-C', d, *a], check=True, capture_output=True, text=True).stdout.strip()
    if not os.path.isdir(d):
        os.makedirs(d)
        run('init', '-q')
        run('fetch', '-q', '--depth', '1', t['url'], t['commit'])
        run('checkout', '-q', 'FETCH_HEAD')
    if run('rev-parse', 'HEAD') != t['commit']:
        raise ValueError('not at the commit in the list')
    return os.path.join(d, t['path'])


def maps(top, out):
    """TypeScript text that an archive carries inside its source maps."""
    for at, _, names in os.walk(top):
        for n in names:
            if not n.endswith('.map'):
                continue
            m = json.load(open(os.path.join(at, n), encoding='utf-8'))
            for source, text in zip(m.get('sources', []), m.get('sourcesContent') or []):
                parts = [x for x in source.split('/') if x not in ('..', '.', '')]
                if not text or not source.endswith('.ts') or 'node_modules' in parts or 'src' not in parts:
                    continue
                to = os.path.join(out, *parts[parts.index('src') + 1:])
                os.makedirs(os.path.dirname(to), exist_ok=True)
                open(to, 'w', encoding='utf-8').write(text)


def copy(src, out):
    """The package's own .ts files and the .json files they import, without its tests."""
    for at, dirs, names in os.walk(src):
        dirs[:] = [x for x in dirs if x not in ('node_modules', 'test', 'tests', '__tests__', 'spec', '.git')]
        for n in names:
            if n.endswith(('.ts', '.json')) and not n.endswith(('.d.ts', '.test.ts', '.spec.ts')):
                to = os.path.join(out, os.path.relpath(os.path.join(at, n), src))
                os.makedirs(os.path.dirname(to), exist_ok=True)
                shutil.copyfile(os.path.join(at, n), to)


def one(p, into):
    try:
        top = archive(p, into)
        if p.get('types'):
            to = os.path.join(into, 'types', 'node_modules', p['name'])
            shutil.rmtree(to, ignore_errors=True)
            shutil.copytree(top, to)
        t = p.get('typescript')
        if t:
            out = os.path.join(into, 'upstream', folder(p['name']), 'src')
            shutil.rmtree(out, ignore_errors=True)
            if t['from'] == 'source maps':
                maps(top, out)
            else:
                copy(git(p, into) if t['from'] == 'git' else os.path.join(top, t['path']), out)
        return None
    except Exception as e:
        return f"{p['name']} {p['version']}: {e}"


if __name__ == '__main__':
    a = argparse.ArgumentParser()
    a.add_argument('--into', default=os.path.join(HERE, 'tmp'))
    a.add_argument('package', nargs='*')
    a = a.parse_args()
    todo = [p for p in json.load(open(os.path.join(HERE, 'packages.json'))) if not a.package or p['name'] in a.package]
    with cf.ThreadPoolExecutor(8) as ex:
        bad = [x for x in ex.map(lambda p: one(p, a.into), todo) if x]
    print(len(todo) - len(bad), 'of', len(todo), 'fetched and checked')
    print('\n'.join(bad))
    sys.exit(bool(bad))
