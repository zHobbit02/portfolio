"""Hero backdrop: the chest tattoo (dome on the horizon, city rushing toward the viewer) as a stippled
landscape behind the bust. Writes a transparent WebP (static fallback) and the point data the hero
renders live with WebGL.

Points file (little-endian): uint32 count, float32 aspect (h / w), float32 dome-centre v,
count * float32[2] (u, v) in 0..1 image space, count * uint8 alpha.

python scripts/backdrop.py assets-src/tattoo-skin.png public/models/backdrop.webp public/models/backdrop-points.bin
"""
import struct
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

from tattoo import ink_mask

rng = np.random.default_rng(9)
WIDTH = 2400
RED = (227, 38, 47)


def main():
    m = ink_mask(sys.argv[1])
    h, w = m.shape
    s = WIDTH / w
    H = int(round(h * s))
    ink = m > 0.45
    # The dome, drawn as a clean arch (measured on the levelled mask: 117 px wide, top at row 20, base at
    # row 108, centred on column 225 = the middle of the crop). Rendered as a black sun with a glowing rim so the
    # red head in front of it stays readable.
    cx, a, top, base = 225, 58.5, 20, 108
    yy, xx = np.mgrid[0 : m.shape[0], 0 : m.shape[1]]
    dy = np.clip((top + a - yy) / a, 0, 1)
    half = np.where(yy < top + a, a * np.sqrt(1 - dy ** 2), a)
    dome = (yy >= top) & (yy <= base) & (np.abs(xx - cx) <= half)
    rim = ndimage.binary_dilation(dome, iterations=3) & ~dome
    ink = (ink & ~ndimage.binary_dilation(dome, iterations=6)) | rim
    vs, us = np.nonzero(ink)
    # Fade the bottom (the photo cuts the tattoo off) and thin the solid dome so it reads as a halo.
    fade = np.clip((h - vs) / (0.15 * h), 0, 1) ** 1.5
    keep = rng.random(len(vs)) < fade
    us, vs = us[keep], vs[keep]
    img = Image.new("RGBA", (WIDTH, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # Fill the dome with the page colour so the city behind it is hidden (a solid black sun).
    dv, du = np.nonzero(dome)
    for xi, yi in zip(du * s, dv * s):
        d.rectangle((xi, yi, xi + s + 1, yi + s + 1), fill=(12, 12, 12, 255))
    for _ in range(3):  # three jittered dots per mask pixel: dense enough at 2400 px wide
        x = (us + rng.uniform(0, 1, len(us))) * s
        y = (vs + rng.uniform(0, 1, len(vs))) * s
        r = rng.uniform(1.0, 2.0, len(us))
        a = (rng.uniform(0.35, 0.75, len(us)) * 255).astype(int)
        for xi, yi, ri, ai in zip(x, y, r, a):
            d.ellipse((xi - ri, yi - ri, xi + ri, yi + ri), fill=(*RED, int(ai)))
    img.save(sys.argv[2], quality=80, method=6)
    print("backdrop", img.size)

    if len(sys.argv) > 3:
        pu = np.concatenate([(us + rng.uniform(0, 1, len(us))) / w for _ in range(6)])
        pv = np.concatenate([(vs + rng.uniform(0, 1, len(vs))) / h for _ in range(6)])
        pa = (rng.uniform(0.35, 0.9, len(pu)) * 255).astype(np.uint8)
        dome_v = (top + (base - top) * 0.5) / h
        with open(sys.argv[3], "wb") as f:
            f.write(struct.pack("<Iff", len(pu), h / w, dome_v))
            f.write(np.stack([pu, pv], 1).astype(np.float32).tobytes())
            f.write(pa.tobytes())
        print("backdrop points", len(pu))


if __name__ == "__main__":
    main()
