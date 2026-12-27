# Recolour the Notebooks chrome: indigo/purple -> teal/mint, cool grey-blue neutrals -> warm cream.
# Palette colours a person picks for content (pens, highlights, section colours) are left alone.
import re, colorsys, sys
src = open(sys.argv[1]).read()
protect = set()
for m in re.finditer(r"\[ *['\"]#[0-9A-Fa-f]{3,6}['\"](?: *, *['\"]#[0-9A-Fa-f]{3,6}['\"]){2,}[^\]]*\]", src):
    protect |= {c.lower() for c in re.findall(r'#[0-9A-Fa-f]{6}|#[0-9A-Fa-f]{3}\b', m.group(0))}
for m in re.finditer(r"(?:sectionColorOptions|COLORS)\s*=\s*\[\[.*?\]\];", src):
    protect |= {c.lower() for c in re.findall(r'#[0-9A-Fa-f]{6}', m.group(0))}
EXPLICIT = {  # key tokens chosen by hand
 '#5661e0':'#2e9a7c','#4a54d1':'#25836a','#e3e6fd':'#d5efe4','#1e2142':'#2e3d3b','#585d80':'#66736f','#4b5075':'#4f5c59',
 '#dde1f7':'#e6dbc8','#e9ebfb':'#efe6d6','#eef0fd':'#f8efdf','#f5f6fe':'#fbf5ea',
 '#ae78d1':'#2e9a7c','#c2410c':'#d9822b','#537f7a':'#2e9a7c',
}
def hx(c):
    c=c[1:]
    if len(c)==3: c=''.join(ch*2 for ch in c)
    return tuple(int(c[i:i+2],16)/255 for i in (0,2,4))
def tohex(r,g,b): return '#%02x%02x%02x'%tuple(max(0,min(255,round(v*255))) for v in (r,g,b))
def remap_rgb(r,g,b):
    h,l,s = colorsys.rgb_to_hls(r,g,b); hd=h*360
    if s<0.32 and 195<=hd<=300 and l>0.72:   # cool blue-grey borders/fills -> warm cream
        return colorsys.hls_to_rgb(38/360, l-0.01, min(0.45, 0.22+ (l-0.72))), True
    if s>=0.18 and 215<=hd<=300:            # indigo / violet chrome -> teal family
        nh=160/360
        if l>0.88: ns=min(0.55,s); nl=l
        elif l>0.7: ns=min(0.45,s); nl=l
        elif l>0.35: ns=min(0.55,s); nl=max(0.30,l-0.18)
        else: ns=min(0.16,s); nl=l+0.02
        return colorsys.hls_to_rgb(nh,nl,ns), True
    if s>=0.12 and 200<=hd<=245 and l<0.32:  # navy ink -> deep slate teal
        return colorsys.hls_to_rgb(162/360, l+0.03, 0.14), True
    return (r,g,b), False
stats={}
def sub_hex(m):
    c=m.group(0); lc=c.lower()
    if lc in protect: return c
    if lc in EXPLICIT: out=EXPLICIT[lc]
    else:
        rgb,ch=remap_rgb(*hx(lc))
        if not ch: return c
        out=tohex(*rgb)
    stats[lc]=out
    return out.upper() if c[1:].isupper() and any(x.isalpha() for x in c[1:]) else out
def sub_rgba(m):
    r,g,b=int(m.group(1)),int(m.group(2)),int(m.group(3))
    if (r,g,b)==(86,97,224): nr=(46,154,124)
    elif (r,g,b)==(30,33,66): nr=(38,52,50)
    else:
        rgb,ch=remap_rgb(r/255,g/255,b/255)
        if not ch: return m.group(0)
        nr=tuple(round(v*255) for v in rgb)
    return 'rgba(%d,%d,%d,'%nr
src = src.replace('--aw-surface:#FFFFFF','--aw-surface:#FFFDF8').replace('--bg:#fff;','--bg:#fffdf8;').replace('--panel:#f7faf9','--panel:#fbf5ea').replace('--soft:#edf4f1','--soft:#e4f4ee').replace('--line:#e3e9e6','--line:#e9dfce').replace('--ink:#263233','--ink:#2e3d3b').replace('--muted:#6b7777','--muted:#6a7976').replace('--purple2:#6b9690','--purple2:#5cb8a5')
import base64
def _logo(m):
    svg=base64.b64decode(m.group(1)).decode()
    if 'E5806A' not in svg: return m.group(0)
    svg=svg.replace('#E5806A','#5BBF9B').replace('#C9573F','#2E9A7C')
    return 'base64,'+base64.b64encode(svg.encode()).decode()
src=re.sub(r'base64,([A-Za-z0-9+/=]{200,1200})(?=" alt=""></span>Notebooks)',_logo,src)
out = re.sub(r'#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b(?![0-9A-Fa-f])', sub_hex, src)
out = re.sub(r'rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,', sub_rgba, out)
open(sys.argv[2],'w').write(out)
print(len(stats),'colours changed; protected',len(protect))
[print(k,'->',v) for k,v in sorted(stats.items())] if len(sys.argv)>3 else None
