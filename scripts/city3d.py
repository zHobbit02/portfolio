"""3D scene for the hero, after the chest tattoo (and the Akira poster it came from): a filled dome on a
terraced platform, a crater of debris made of the tattoo's own strokes, and a city of blocks around it.

Output (little-endian), positions quantised to uint16 over the scene bounds:
uint32 count, f32 xMin, xMax, yMin, yMax, zMin, zMax, count * uint16[3] xyz, count * uint8 tag.
tag 255 = dome; otherwise tag is the point's brightness (block tops bright, sides dimmer, debris in between).

python scripts/city3d.py assets-src/tattoo-skin.png public/models/city3d.bin
"""
import struct
import sys

import numpy as np
from scipy import ndimage

from tattoo import ink_mask

rng = np.random.default_rng(42)
DOME_R = 1.0
CITY_R = 14.0


def dome(n=26000):
    v = rng.normal(size=(n * 2, 3))
    v /= np.linalg.norm(v, axis=1, keepdims=True)
    v = v[v[:, 1] >= 0][:n] * DOME_R
    return v, np.full(len(v), 255, np.uint8)


def platform():
    """Stepped rings around the base of the dome."""
    pts, tags = [], []
    for i, (r0, r1, h) in enumerate([(1.02, 1.25, 0.10), (1.25, 1.5, 0.06), (1.5, 1.75, 0.03)]):
        k = int(9000 * (r1 ** 2 - r0 ** 2))
        r = np.sqrt(rng.uniform(r0 ** 2, r1 ** 2, k))
        a = rng.uniform(0, 2 * np.pi, k)
        pts.append(np.stack([r * np.cos(a), np.full(k, h), r * np.sin(a)], 1))
        tags.append(np.full(k, 200 - 30 * i, np.uint8))
        # riser face at r0
        k2 = int(2500 * r0)
        a = rng.uniform(0, 2 * np.pi, k2)
        pts.append(np.stack([r0 * np.cos(a), rng.uniform(0, h, k2), r0 * np.sin(a)], 1))
        tags.append(np.full(k2, 120, np.uint8))
    return np.vstack(pts), np.concatenate(tags)


def strokes(path):
    m = ink_mask(path) > 0.45
    lab, n = ndimage.label(m)
    out = []
    for sl, k in zip(ndimage.find_objects(lab), range(1, n + 1)):
        ys, xs = np.nonzero(lab[sl] == k)
        if not 12 <= len(xs) <= 500:
            continue
        p = np.stack([xs - xs.mean(), ys - ys.mean()], 1).astype(float)
        ang = np.arctan2(*np.linalg.eigh(np.cov(p.T))[1][:, -1][::-1])
        c, s = np.cos(-ang), np.sin(-ang)
        out.append(p @ np.array([[c, -s], [s, c]]).T)
    return out


def debris(pieces, n_frag=1700):
    """Tattoo strokes laid flat on the ground, aimed away from the dome: the blast field."""
    pts, tags = [], []
    for _ in range(n_frag):
        r = 1.75 + rng.gamma(2.0, 0.55)
        if r > 5.5:
            continue
        a = rng.uniform(0, 2 * np.pi)
        piece = pieces[rng.integers(len(pieces))]
        scale = 0.006 * (1 + 0.35 * r) * rng.uniform(0.7, 1.3)
        q = piece * scale
        c, s = np.cos(a), np.sin(a)
        xz = q @ np.array([[c, -s], [s, c]]).T + [r * c, r * s]
        y = rng.uniform(0, 0.05) + np.abs(rng.normal(0, 0.01, len(q)))
        pts.append(np.stack([xz[:, 0], y, xz[:, 1]], 1))
        tags.append(np.full(len(q), int(rng.uniform(140, 230)), np.uint8))
    return np.vstack(pts), np.concatenate(tags)


def city():
    """Blocks on a street grid; near the crater they are shorter, broken and sparser."""
    pts, tags = [], []
    step = 0.42
    for gx in np.arange(-CITY_R, CITY_R, step):
        for gz in np.arange(-CITY_R, CITY_R, step):
            cx, cz = gx + rng.uniform(-0.04, 0.04), gz + rng.uniform(-0.04, 0.04)
            r = np.hypot(cx, cz)
            if r < 3.2 or r > CITY_R:
                continue
            damage = np.clip((5.5 - r) / 2.3, 0, 1)        # 1 at the crater edge, 0 beyond r = 5.5
            if rng.random() < 0.25 + 0.5 * damage:
                continue
            w = rng.uniform(0.16, 0.3)
            d = rng.uniform(0.16, 0.3)
            h = rng.uniform(0.12, 0.9) * (1 - 0.75 * damage) * (1 + 0.6 * rng.random() ** 4)
            # sample count from visible area, thinner far away (perspective shrinks them anyway)
            k_top = int(w * d * 600 / (1 + r / 6))
            k_side = int((w + d) * h * 600 / (1 + r / 6))
            top = np.stack([rng.uniform(-w / 2, w / 2, k_top), np.full(k_top, h), rng.uniform(-d / 2, d / 2, k_top)], 1)
            side = rng.integers(0, 4, k_side)
            t = rng.uniform(-0.5, 0.5, k_side)
            yy = rng.uniform(0, h, k_side)
            sx = np.where(side < 2, t * w, np.where(side == 2, w / 2, -w / 2))
            sz = np.where(side < 2, np.where(side == 0, d / 2, -d / 2), t * d)
            sides = np.stack([sx, yy, sz], 1)
            pts.append(top + [cx, 0, cz])
            tags.append(np.full(k_top, 235, np.uint8))
            pts.append(sides + [cx, 0, cz])
            tags.append((90 + 60 * (side % 2)).astype(np.uint8))   # two side tones read as light and shadow
    return np.vstack(pts), np.concatenate(tags)


def main():
    parts = [dome(), platform(), debris(strokes(sys.argv[1])), city()]
    p = np.vstack([a for a, _ in parts]).astype(np.float32)
    t = np.concatenate([b for _, b in parts])
    lo, hi = p.min(0), p.max(0)
    q = np.round((p - lo) / (hi - lo) * 65535).astype(np.uint16)
    with open(sys.argv[2], "wb") as f:
        f.write(struct.pack("<I6f", len(p), lo[0], hi[0], lo[1], hi[1], lo[2], hi[2]))
        f.write(q.tobytes())
        f.write(t.astype(np.uint8).tobytes())
    print("points", len(p), {name: len(a) for name, (a, _) in zip(["dome", "platform", "debris", "city"], parts)})


if __name__ == "__main__":
    main()
