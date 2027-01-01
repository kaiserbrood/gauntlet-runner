#!/usr/bin/env python3
"""Run this after every change; it needs nothing but Python itself. It makes two things:
1. the version numbers in index.html (main.js?v=...), so a browser never mixes a new page with an old file it still remembers
2. offline/Gauntlet Runner.html, the whole page in one file that opens without internet
Run it from anywhere: python3 tools/build.py"""
import base64, hashlib, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
read = lambda name: (ROOT / name).read_text(encoding='utf-8')
b64 = lambda name: base64.b64encode((ROOT / name).read_bytes()).decode()

# ---------- 1. the version numbers: a file gets a new one when its content changes
page = re.sub(r'((?:src|href)="[\w.-]+\.(?:js|css))\?v=\w+"', r'\1"', read('index.html'))
version = lambda name: hashlib.sha256((ROOT / name).read_bytes()).hexdigest()[:8]
(ROOT / 'index.html').write_text(re.sub(r'((?:src|href)=")([\w.-]+\.(?:js|css))"', lambda m: f'{m.group(1)}{m.group(2)}?v={version(m.group(2))}"', page), encoding='utf-8')

# ---------- 2. everything in one file
def once(old, new):
    global page
    assert page.count(old) == 1, (page.count(old), old[:80]); page = page.replace(old, new)
def script(name):
    code = read(name); assert '</script' not in code.lower(); return '<script>\n' + code.strip('\n') + '\n</script>'
css = re.sub(r'url\((fonts/[\w-]+\.woff2)\)', lambda m: f'url(data:font/woff2;base64,{b64(m.group(1))})', read('style.css'))
once('<link rel="stylesheet" href="style.css">', '<style>\n' + css + '</style>')
once('<!DOCTYPE html>', '''<!DOCTYPE html>
<!-- Gauntlet Runner, everything in one file: double-click to open it, no internet needed. Tested in Chrome.
     Drawn with three.js r128 (MIT). Typefaces Besley and Encode Sans Expanded (SIL Open Font License 1.1). -->''')
sound = '\n'.join(f'<script type="text/plain" id="mp3-{k}">{b64(k + ".mp3")}</script>' for k in ('film', 'sfx', 'hall', 'march', 'protocol'))
for name in re.findall(r'<script src="([\w.-]+)"></script>', page): once(f'<script src="{name}"></script>', (sound + '\n' if name == 'sound.js' else '') + script(name))
out = ROOT / 'offline/Gauntlet Runner.html'
out.parent.mkdir(exist_ok=True); out.write_text(page, encoding='utf-8'); print(out.name, round(out.stat().st_size / 1e6, 2), 'MB')
