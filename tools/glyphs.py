"""Make MapLibre SDF glyph PBFs from a TTF.

  python tools/glyphs.py <font.ttf> "<Font Stack Name>" [raise]

raise (24 px units, default 0) lifts every glyph, for fonts whose capitals sit low in the em box
and so look below centre in road shields and labels (Jersey 10 uses 3).

Writes fonts/<Font Stack Name>/<start>-<end>.pbf for all 256 ranges (MapLibre drops whole
tiles if a range is missing, so ranges the font doesn't cover are written empty).
Glyphs are rendered at 8x, turned into a signed distance field and sampled at 24 px
(radius 8, cutoff 0.25, 3 px buffer: the same layout MapLibre's own glyphs use).
Needs: pip install freetype-py numpy scipy
"""
import os, sys
import numpy as np, freetype
from scipy.ndimage import distance_transform_edt

SIZE, BUF, RADIUS, CUTOFF, UP = 24, 3, 8, 0.25, 8


def varint(n):
    out = bytearray()
    while True:
        b = n & 0x7f; n >>= 7
        if n: out.append(b | 0x80)
        else: out.append(b); return bytes(out)


def zz(n): return (n << 1) ^ (n >> 31)
def fld(num, val): return varint(num << 3 | 2) + varint(len(val)) + val
def num(f, v): return varint(f << 3) + varint(v)


def glyph(face, code, lift=0):
    face.set_char_size(SIZE * 64); face.load_char(code, freetype.FT_LOAD_DEFAULT)
    adv = round(face.glyph.advance.x / 64)
    face.set_char_size(SIZE * UP * 64); face.load_char(code, freetype.FT_LOAD_RENDER | freetype.FT_LOAD_TARGET_MONO)
    g = face.glyph; bm = g.bitmap
    if bm.width == 0 or bm.rows == 0:
        return num(1, code) + num(3, 0) + num(4, 0) + num(5, 0) + num(6, zz(-26)) + num(7, adv)
    # unpack the 1-bit bitmap
    pitch = bm.pitch; raw = np.frombuffer(bytes(bm.buffer), np.uint8).reshape(bm.rows, pitch)
    hi = np.unpackbits(raw, axis=1)[:, :bm.width].astype(bool)
    left, top = g.bitmap_left / UP, g.bitmap_top / UP
    # 24 px cell grid that covers the glyph
    x0, y1 = int(np.floor(left)), int(np.ceil(top))
    w = int(np.ceil(left + bm.width / UP)) - x0; h = y1 - int(np.floor(top - bm.rows / UP))
    pad = (BUF + 1) * UP
    W, H = (w + 2 * BUF) * UP, (h + 2 * BUF) * UP
    canvas = np.zeros((H + 2 * pad, W + 2 * pad), bool)
    ox = pad + BUF * UP + round((left - x0) * UP); oy = pad + BUF * UP + round((y1 - top) * UP)
    canvas[oy:oy + bm.rows, ox:ox + bm.width] = hi
    d = (distance_transform_edt(~canvas) - distance_transform_edt(canvas)) / UP   # + outside, in 24 px units
    ys = pad + (np.arange(h + 2 * BUF) + 0.5) * UP; xs = pad + (np.arange(w + 2 * BUF) + 0.5) * UP
    s = d[ys.astype(int)][:, xs.astype(int)]
    val = np.clip(np.round(255 - 255 * (s / RADIUS + CUTOFF)), 0, 255).astype(np.uint8)
    return (num(1, code) + fld(2, val.tobytes()) + num(3, w) + num(4, h) +
            num(5, zz(x0)) + num(6, zz(y1 - 27 + lift)) + num(7, adv))


def main(ttf, name, lift='0'):
    lift = int(lift)
    face = freetype.Face(ttf)
    codes = sorted(c for c, _ in face.get_chars() if c < 65536)
    out = os.path.join(os.path.dirname(__file__), '..', 'fonts', name); os.makedirs(out, exist_ok=True)
    for start in range(0, 65536, 256):
        rng = f'{start}-{start + 255}'
        gl = b''.join(fld(3, glyph(face, c, lift)) for c in codes if start <= c <= start + 255)
        stack = fld(1, name.encode()) + fld(2, rng.encode()) + gl
        open(os.path.join(out, rng + '.pbf'), 'wb').write(fld(1, stack))


if __name__ == '__main__':
    main(*sys.argv[1:4])
