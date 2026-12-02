"""Draw the chest tattoo onto the point cloud as bright points that follow the chest surface.

The ink mask comes from a photo of the tattoo on skin (dark ink vs local skin tone).
python scripts/tattoo.py in.bin assets-src/tattoo-skin.png out.bin
"""
import sys

import numpy as np
from PIL import Image, ImageFilter
from scipy.interpolate import griddata
from scipy.spatial import cKDTree

from face_from_photo import read, to_model, to_photo, write

rng = np.random.default_rng(3)
CROP = (34, 160, 484, 414)         # x0, y0, x1, y1 of the tattoo in the skin photo, centred on the dome
LEVEL_DEG = 1.9                    # the photo is tilted: wing tops sit 11 px lower on the right
DOME = (255.5, 230)                # dome centre in the skin photo (rotation pivot)
TARGET = (115, 258, 385)           # left X, top Y, right X on the chest, in TRELLIS photo pixels
MAX_POINTS = 30000


def ink_mask(path):
    im = Image.open(path).convert("L").rotate(LEVEL_DEG, resample=Image.BICUBIC, center=DOME, fillcolor=200)
    g = np.asarray(im, dtype=float)
    bg = np.asarray(im.filter(ImageFilter.GaussianBlur(18)), dtype=float)
    ink = np.clip((bg - g) / 40, 0, 1)
    dark = np.clip((110 - g) / 40, 0, 1)  # solid dome: local contrast misses its middle
    x0, y0, x1, y1 = CROP
    m = np.maximum(ink, dark)[y0:y1, x0:x1]
    # Collarbone shadow on the photo's left edge reads as ink: the real wing tops start at row ~22.
    m[:20] = 0
    m[:36, :40] = 0
    return m


def main():
    src, photo, dst = sys.argv[1:4]
    pos, lum, nor = read(src)
    m = ink_mask(photo)
    vs, us = np.nonzero(m > 0.45)
    # The photo cuts the tattoo off at the bottom: thin the last 30% out so it fades instead of a hard line.
    h = m.shape[0]
    fade = np.clip((h - vs) / (0.3 * h), 0, 1)
    keep = rng.random(len(vs)) < fade ** 1.5
    us, vs = us[keep], vs[keep]
    if len(us) > MAX_POINTS:
        pick = rng.choice(len(us), MAX_POINTS, replace=False)
        us, vs = us[pick], vs[pick]
    h, w = m.shape
    left, top, right = TARGET
    scale = (right - left) / w
    X = left + (us + rng.uniform(0, 1, len(us))) * scale
    Y = top + (vs + rng.uniform(0, 1, len(vs))) * scale
    mx, my = to_model(X, Y)

    # Chest surface: front-facing model points below the neck.
    PX, PY = to_photo(pos[:, 0], pos[:, 1])
    chest = (nor[:, 2] > 0.2) & (PY > top - 30) & (PY < top + h * scale + 30) & (PX > left - 40) & (PX < right + 40)
    xy = pos[chest][:, :2]
    mz = griddata(xy, pos[chest][:, 2], (mx, my), method="linear")
    near = griddata(xy, pos[chest][:, 2], (mx, my), method="nearest")
    mz = np.where(np.isnan(mz), near, mz) + 0.004  # sit just above the shirt points
    _, idx = cKDTree(xy).query(np.stack([mx, my], 1))
    tn = nor[chest][idx]

    tp = np.stack([mx, my, mz], 1)
    write(dst, np.vstack([pos, tp]), np.concatenate([lum, np.full(len(tp), 255)]), np.vstack([nor, tn]))
    print("tattoo points", len(tp))


if __name__ == "__main__":
    main()
