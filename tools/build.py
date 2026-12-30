#!/usr/bin/env python3
"""Builds three things from the sources, with nothing but Python itself:
1. style.css, from tools/style.src.css plus the drawn brass frame and rosette
2. the version numbers in index.html (main.js?v=...), so a browser never mixes a new page with an old file it still remembers
3. offline/Gauntlet Runner - A.T.O.M. Neural Atlas.html, the whole page in one file that opens without internet
Run it from anywhere: python3 tools/build.py"""
import base64, hashlib, pathlib, re, urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent.parent
b64 = lambda p: base64.b64encode(p.read_bytes()).decode()

# ---------- 1. the style sheet
def uri(svg): return 'data:image/svg+xml,' + urllib.parse.quote(svg, safe=" ='/:,.()-;").replace('"', "'")

def frame(bezel):
    P = lambda i, r: f"M{i+r} {i}H{128-i-r}A{r} {r} 0 0 0 {128-i} {i+r}V{128-i-r}A{r} {r} 0 0 0 {128-i-r} {128-i}H{i+r}A{r} {r} 0 0 0 {i} {128-i-r}V{i+r}A{r} {r} 0 0 0 {i+r} {i}Z"
    brass = ''.join(f"<stop offset='{o}' stop-color='{c}'/>" for o, c in ((0, '#fff5d6'), (.16, '#e2b45f'), (.36, '#94602a'), (.5, '#f3d593'), (.66, '#87561f'), (.84, '#dcae5b'), (1, '#fff0c4')))
    defs = f"<linearGradient id='b' x1='0' y1='0' x2='1' y2='1'>{brass}</linearGradient><radialGradient id='s' cx='.36' cy='.3' r='.8'><stop offset='0' stop-color='#fff8e2'/><stop offset='.45' stop-color='#d9a954'/><stop offset='1' stop-color='#4a2b0b'/></radialGradient>"
    screws = ''.join(f"<circle cx='{x}' cy='{y}' r='4.6' fill='url(#s)'/><path d='M{x-2.6} {y+a}L{x+2.6} {y-a}' stroke='#3a2208' stroke-width='1.1'/>" for x, y, a in ((6, 6, 1.6), (122, 6, -1.2), (6, 122, -2), (122, 122, 1)))
    return uri(f"<svg xmlns='http://www.w3.org/2000/svg' width='128' height='128'><defs>{defs}</defs><path d='{P(2,14)}{P(15,7)}' fill='{bezel}' fill-rule='evenodd'/><path d='{P(2,14)}' fill='none' stroke='#1c0f03' stroke-width='4'/><path d='{P(2.5,13.5)}' fill='none' stroke='url(#b)' stroke-width='3.2'/><path d='{P(8,13)}' fill='none' stroke='#e8bd6c' stroke-opacity='.75' stroke-width='1'/>{screws}</svg>")

n = 30
rose = ''.join(f"<ellipse cx='220' cy='220' rx='205' ry='78' transform='rotate({i*180/n:.1f} 220 220)'/>" for i in range(n))
rose = uri(f"<svg xmlns='http://www.w3.org/2000/svg' width='440' height='440'><g fill='none' stroke='#f0cf8c' stroke-opacity='.17' stroke-width='.8'>{rose}</g></svg>")
css = (ROOT / 'tools/style.src.css').read_text(encoding='utf-8')
for k, v in (('@BLUE@', frame('#070b26')), ('@GREEN@', frame('#03181d')), ('@ROSE@', rose)): css = css.replace(k, v)
(ROOT / 'style.css').write_text(css, encoding='utf-8')

# ---------- 2. the version numbers: a file gets a new one when its content changes
page = re.sub(r'((?:src|href)="[\w.-]+\.(?:js|css))\?v=\w+"', r'\1"', (ROOT / 'index.html').read_text(encoding='utf-8'))
version = lambda name: hashlib.sha256((ROOT / name).read_bytes()).hexdigest()[:8]
(ROOT / 'index.html').write_text(re.sub(r'((?:src|href)=")([\w.-]+\.(?:js|css))"', lambda m: f'{m.group(1)}{m.group(2)}?v={version(m.group(2))}"', page), encoding='utf-8')

# ---------- 3. everything in one file
def once(old, new):
    global page
    assert page.count(old) == 1, (page.count(old), old[:80]); page = page.replace(old, new)
def script(code):
    assert '</script' not in code.lower(); return '<script>\n' + code.strip('\n') + '\n</script>'
css = re.sub(r"url\(fonts/([\w-]+\.woff2)\)", lambda m: f"url(data:font/woff2;base64,{b64(ROOT/'fonts'/m.group(1))})", css)
once('<link rel="stylesheet" href="style.css">', '<style>\n' + css + '</style>')
once('<!DOCTYPE html>', '''<!DOCTYPE html>
<!-- Gauntlet Runner, everything in one file: double-click to open it, no internet needed. Tested in Chrome.
     Drawn with three.js r128 (MIT). Typefaces Cinzel, Cinzel Decorative and Alegreya Sans (SIL Open Font License 1.1). -->''')
sound = '\n'.join(f'<script type="text/plain" id="mp3-{k}">{b64(ROOT/(k+".mp3"))}</script>' for k in ('film', 'sfx', 'hall', 'march', 'menu'))
for f in ('three', 'fx', 'heart', 'hall', 'crawler', 'cog', 'title', 'sound', 'edition', 'main'):
    once(f'<script src="{f}.js"></script>', (sound + '\n' if f == 'sound' else '') + script((ROOT / f'{f}.js').read_text(encoding='utf-8')))
out = ROOT / 'offline/Gauntlet Runner - A.T.O.M. Neural Atlas.html'
out.parent.mkdir(exist_ok=True); out.write_text(page, encoding='utf-8'); print(out.name, round(out.stat().st_size / 1e6, 2), 'MB')
