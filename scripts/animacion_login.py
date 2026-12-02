# Genera la animación Lottie del login (puesto de mercado + clienta + vendedora) y una vista previa PNG.
# Uso: python scripts/animacion_login.py assets/lottie/mercado.json vista-previa.png   (requiere Pillow)
import json, math, sys
from PIL import Image, ImageDraw

OUT_JSON, OUT_PREVIEW = sys.argv[1], sys.argv[2]
W, H, FR, OP = 400, 220, 30, 150

def hexc(h, a=1.0):
    h = h.lstrip('#'); return [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)] + [a]

PINE_DEEP = '#12342A'; PINE = '#1D4D3B'; ROOF = '#2B6B52'; MARIGOLD = '#F2B632'; WHITE = '#FFFFFF'
WOOD = '#F6E7C8'; WOOD_DARK = '#E2CFA6'; CRATE = '#B9854E'; RED = '#E4572E'; GREEN = '#7DB36A'
SKIN_A = '#E9B38C'; SKIN_B = '#C98B62'; HAIR_A = '#3A2A20'; HAIR_B = '#1E1A17'
CORAL = '#E86A4A'; JEANS = '#5B7FA6'

# ---------- Figuras (coordenadas del lienzo) ----------
def rect(cx, cy, w, h, r, color, alpha=1.0): return ('rect', cx, cy, w, h, r, color, alpha)
def ell(cx, cy, w, h, color, alpha=1.0): return ('ell', cx, cy, w, h, color, alpha)
def poly(pts, color, alpha=1.0): return ('poly', pts, color, alpha)
def line(pts, color, width): return ('line', pts, color, width)

# Propiedad animada: lista de (frame, valor) o valor fijo
def layer(name, shapes, anchor=(0, 0), pos=None, rot=0, scale=100, opacity=100):
    return dict(name=name, shapes=shapes, anchor=anchor, pos=pos or anchor, rot=rot, scale=scale, opacity=opacity)

def bob(base, amp, frames):  # sube y baja en bucle
    return [(f, base - (amp if i % 2 else 0)) for i, f in enumerate(frames)]

loop4 = [0, 37, 75, 112, 150]

# Globo que aparece con rebote y desaparece al final del ciclo
def pop(t_in, t_out):
    return [(0, 0), (t_in, 0), (t_in + 7, 112), (t_in + 11, 100), (t_out, 100), (t_out + 8, 0), (OP, 0)]

layers = [
    # El primero queda encima de todo.
    layer('globo-vendedora', [
        rect(194, 92, 60, 34, 14, MARIGOLD),
        poly([(214, 104), (226, 104), (232, 114)], MARIGOLD),
        line([(181, 92), (191, 101), (207, 84)], PINE_DEEP, 4.5),
    ], anchor=(228, 110), scale=pop(62, 128)),
    layer('globo-clienta', [
        rect(82, 46, 66, 36, 14, WHITE),
        poly([(92, 60), (104, 60), (102, 74)], WHITE),
        ell(67, 46, 8, 8, PINE), ell(82, 46, 8, 8, PINE), ell(97, 46, 8, 8, PINE),
    ], anchor=(102, 72), scale=pop(12, 128)),
    layer('etiqueta-precio', [
        line([(362, 58), (362, 74)], WHITE, 2),
        poly([(352, 80), (362, 72), (372, 80), (372, 100), (352, 100)], MARIGOLD),
        ell(362, 81, 5, 5, PINE_DEEP),
        rect(362, 92, 12, 3, 1.5, PINE_DEEP),
    ], anchor=(362, 58), rot=[(0, -9), (37, 9), (75, -9), (112, 9), (150, -9)]),
    # Mostrador con frutas (tapa el cuerpo de la vendedora)
    layer('mostrador', [
        rect(300, 172, 172, 56, 6, WOOD),
        rect(300, 148, 172, 8, 3, WOOD_DARK),
        rect(255, 137, 52, 14, 3, CRATE), rect(345, 137, 52, 14, 3, CRATE),
        ell(240, 126, 16, 16, RED), ell(255, 124, 16, 16, MARIGOLD), ell(270, 126, 16, 16, GREEN),
        ell(330, 126, 16, 16, MARIGOLD), ell(345, 124, 16, 16, RED), ell(360, 126, 16, 16, MARIGOLD),
        rect(300, 180, 60, 18, 9, WOOD_DARK),
    ]),
    layer('brazo-vendedora', [
        rect(322, 100, 10, 30, 5, WHITE),
        ell(322, 84, 13, 13, SKIN_A),
    ], anchor=(320, 116), rot=[(0, 165), (58, 165), (66, 8), (74, 30), (82, 8), (90, 30), (98, 8), (116, 8), (126, 165), (OP, 165)]),
    layer('vendedora', [
        rect(300, 128, 46, 52, 16, WHITE),
        rect(300, 136, 28, 38, 6, MARIGOLD),
        ell(300, 91, 30, 30, SKIN_A),
        ell(300, 80, 34, 16, HAIR_A),
        ell(314, 86, 10, 14, HAIR_A),
    ]),
    layer('toldo', [
        poly([(206, 30), (394, 30), (380, 16), (220, 16)], ROOF),
        *[rect(212 + 29.33 * i + 14.67, 43, 29.33, 26, 0, MARIGOLD if i % 2 == 0 else WHITE) for i in range(6)],
        *[ell(212 + 29.33 * i + 14.67, 56, 29.33, 26, MARIGOLD if i % 2 == 0 else WHITE) for i in range(6)],
        rect(222, 128, 6, 144, 3, ROOF), rect(378, 128, 6, 144, 3, ROOF),
    ]),
    # Clienta con su funda de compras
    layer('funda', [
        line([(128, 166), (128, 160), (140, 160), (140, 166)], WHITE, 3),
        rect(134, 180, 28, 30, 5, MARIGOLD),
        rect(134, 176, 12, 3, 1.5, PINE_DEEP, 0.35),
    ], anchor=(134, 160), rot=[(0, -7), (37, 7), (75, -7), (112, 7), (150, -7)],
       pos=[(f, (134, y)) for f, y in bob(160, 3, loop4)]),
    layer('clienta', [
        rect(100, 190, 12, 30, 6, JEANS), rect(116, 190, 12, 30, 6, JEANS),
        rect(108, 148, 44, 58, 18, CORAL),
        rect(128, 150, 10, 32, 5, CORAL),
        ell(108, 104, 30, 30, SKIN_B),
        ell(108, 93, 34, 18, HAIR_B),
        ell(94, 104, 10, 22, HAIR_B),
    ], anchor=(108, 200), pos=[(f, (108, y)) for f, y in bob(200, 3, loop4)]),
    layer('piso', [rect(200, 206, 370, 6, 3, WHITE, 0.1)]),
]

# ---------- Exportar a Lottie ----------
def ease(kf, dims):
    return {"i": {"x": [0.4] * dims, "y": [1] * dims}, "o": {"x": [0.6] * dims, "y": [0] * dims}}

def prop(v, dims):
    if isinstance(v, list) and v and isinstance(v[0], tuple):
        ks = []
        for i, (t, val) in enumerate(v):
            s = list(val) + [0] if dims == 3 else ([val, val, 100] if dims == -1 else [val])
            k = {"t": t, "s": s}
            if i < len(v) - 1: k.update(ease(k, 1))
            ks.append(k)
        return {"a": 1, "k": ks}
    if dims == 3: return {"a": 0, "k": list(v) + [0]}
    if dims == -1: return {"a": 0, "k": [v, v, 100]}
    return {"a": 0, "k": v}

TR0 = {"ty": "tr", "p": {"a": 0, "k": [0, 0]}, "a": {"a": 0, "k": [0, 0]}, "s": {"a": 0, "k": [100, 100]},
       "r": {"a": 0, "k": 0}, "o": {"a": 0, "k": 100}, "sk": {"a": 0, "k": 0}, "sa": {"a": 0, "k": 0}}

def path(pts, closed):
    n = len(pts)
    return {"ty": "sh", "ks": {"a": 0, "k": {"i": [[0, 0]] * n, "o": [[0, 0]] * n, "v": [list(p) for p in pts], "c": closed}}}

def fill(color, alpha): return {"ty": "fl", "c": {"a": 0, "k": hexc(color)}, "o": {"a": 0, "k": alpha * 100}, "r": 1}

def to_group(s, i):
    kind = s[0]
    if kind == 'rect':
        _, cx, cy, w, h, r, c, a = s
        it = [{"ty": "rc", "d": 1, "p": {"a": 0, "k": [cx, cy]}, "s": {"a": 0, "k": [w, h]}, "r": {"a": 0, "k": r}}, fill(c, a)]
    elif kind == 'ell':
        _, cx, cy, w, h, c, a = s
        it = [{"ty": "el", "d": 1, "p": {"a": 0, "k": [cx, cy]}, "s": {"a": 0, "k": [w, h]}}, fill(c, a)]
    elif kind == 'poly':
        _, pts, c, a = s
        it = [path(pts, True), fill(c, a)]
    else:
        _, pts, c, w = s
        it = [path(pts, False), {"ty": "st", "c": {"a": 0, "k": hexc(c)}, "o": {"a": 0, "k": 100},
                                 "w": {"a": 0, "k": w}, "lc": 2, "lj": 2, "ml": 4}]
    return {"ty": "gr", "nm": f"forma-{i}", "it": it + [TR0]}

lottie_layers = []
for idx, L in enumerate(layers):
    lottie_layers.append({
        "ddd": 0, "ind": idx + 1, "ty": 4, "nm": L['name'], "sr": 1, "ao": 0, "bm": 0,
        "ip": 0, "op": OP, "st": 0,
        "ks": {"o": prop(L['opacity'], 1), "r": prop(L['rot'], 1), "p": prop(L['pos'], 3),
               "a": prop(L['anchor'], 3), "s": prop(L['scale'], -1)},
        # Lottie dibuja las formas en orden inverso: se invierte para mantener el orden de la lista.
        "shapes": [to_group(s, i) for i, s in enumerate(L['shapes'])][::-1],
    })

anim = {"v": "5.7.4", "fr": FR, "ip": 0, "op": OP, "w": W, "h": H, "nm": "al-toque-mercado", "ddd": 0,
        "assets": [], "layers": lottie_layers}
with open(OUT_JSON, 'w', encoding='utf8') as f:
    json.dump(anim, f, separators=(',', ':'))

# ---------- Vista previa con PIL ----------
def value_at(v, t):
    if not (isinstance(v, list) and v and isinstance(v[0], tuple)): return v
    for (t0, a), (t1, b) in zip(v, v[1:]):
        if t0 <= t <= t1:
            u = 0 if t1 == t0 else (t - t0) / (t1 - t0)
            u = u * u * (3 - 2 * u)
            if isinstance(a, tuple): return tuple(x + (y - x) * u for x, y in zip(a, b))
            return a + (b - a) * u
    return v[-1][1]

def render(t, S=3):
    img = Image.new('RGBA', (W * S, H * S), PINE_DEEP)
    for L in reversed(layers):
        ax, ay = L['anchor']; px, py = value_at(L['pos'], t)
        rot = math.radians(value_at(L['rot'], t)); sc = value_at(L['scale'], t) / 100
        if sc <= 0.01: continue
        def T(x, y):
            dx, dy = (x - ax) * sc, (y - ay) * sc
            return ((px + dx * math.cos(rot) - dy * math.sin(rot)) * S, (py + dx * math.sin(rot) + dy * math.cos(rot)) * S)
        lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
        for s in L['shapes']:
            if s[0] in ('rect', 'ell'):
                cx, cy, w, h = s[1:5]
                pts = [T(cx - w / 2, cy - h / 2), T(cx + w / 2, cy + h / 2)]
                (x0, y0), (x1, y1) = pts
                box = [min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1)]
                col = tuple(int(c * 255) for c in hexc(s[6] if s[0] == 'rect' else s[5], s[7] if s[0] == 'rect' else s[6]))
                if s[0] == 'rect': d.rounded_rectangle(box, radius=s[5] * sc * S, fill=col)
                else: d.ellipse(box, fill=col)
            elif s[0] == 'poly':
                d.polygon([T(*p) for p in s[1]], fill=tuple(int(c * 255) for c in hexc(s[2], s[3])))
            else:
                d.line([T(*p) for p in s[1]], fill=tuple(int(c * 255) for c in hexc(s[2])), width=int(s[3] * S), joint='curve')
        img = Image.alpha_composite(img, lay)
    return img.resize((W * 2, H * 2), Image.LANCZOS)

frames = [render(t) for t in (5, 40, 86)]
sheet = Image.new('RGBA', (W * 2, H * 2 * 3), PINE_DEEP)
for i, fimg in enumerate(frames): sheet.paste(fimg, (0, H * 2 * i))
sheet.save(OUT_PREVIEW)
print('ok', len(json.dumps(anim)) // 1024, 'KB')
