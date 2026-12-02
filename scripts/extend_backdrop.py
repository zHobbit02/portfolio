"""Widen the tattoo landscape beyond the edges of the photo, in the tattoo's own strokes.

Strokes (connected ink blobs) are cut out of the tattoo mask and scattered around it: each copy is turned
to point at the vanishing point on the horizon (under the dome) and grows with distance, so the city keeps
rushing toward the viewer past the original frame.

Reads the float points file from backdrop.py and writes the final, compact file the site loads
(little-endian): uint32 count, f32 aspect, f32 dome v, f32 uMin, uMax, vMin, vMax,
count * uint16[2] (u, v) quantised to those ranges, count * uint8 alpha.

Also writes the filled dome (same format) for the "sun" hero variant when a 4th path is given.

python scripts/extend_backdrop.py assets-src/tattoo-skin.png assets-src/backdrop-points.bin public/models/backdrop-points.bin public/models/backdrop-dome.bin
"""
import struct
import sys

import numpy as np
from scipy import ndimage

from tattoo import ink_mask

rng = np.random.default_rng(21)
U_RANGE = (-0.3, 1.3)       # covers the viewport plus parallax margin at the desktop scale (0.8 vw)
V_RANGE = (0.07, 2.2)       # from just above the wing tops down past the bottom of tall screens
HORIZON_V = 108 / 254       # dome base row / mask height
STEP = 0.022                # candidate spacing (image widths)


def strokes(m):
    lab, n = ndimage.label(m)
    out = []
    for sl, k in zip(ndimage.find_objects(lab), range(1, n + 1)):
        ys, xs = np.nonzero(lab[sl] == k)
        if not 12 <= len(xs) <= 500:
            continue
        pts = np.stack([xs - xs.mean(), ys - ys.mean()], 1).astype(float)
        # principal axis, so the stroke can be re-aimed
        ang = np.arctan2(*np.linalg.eigh(np.cov(pts.T))[1][:, -1][::-1])
        c, s = np.cos(-ang), np.sin(-ang)
        out.append(pts @ np.array([[c, -s], [s, c]]).T)   # stroke laid along +x
    return out


def main():
    src, points_in, dst = sys.argv[1], sys.argv[2], sys.argv[3]
    m = ink_mask(src) > 0.45
    h, w = m.shape
    pieces = strokes(m)
    coverage = m[int(HORIZON_V * h):].mean()            # how much of the ground the city covers

    buf = open(points_in, "rb").read()
    n, aspect, dome_v = struct.unpack("<Iff", buf[:12])
    uv = np.frombuffer(buf, np.float32, n * 2, 12).reshape(-1, 2)
    alpha = np.frombuffer(buf, np.uint8, n, 12 + n * 8)

    vp = np.array([0.5, HORIZON_V])                    # vanishing point, image space (v in image heights)
    new_uv, new_a = [], []
    us = np.arange(*U_RANGE, STEP)
    vs = np.arange(*V_RANGE, STEP / aspect)
    for v in vs:
        for u in us:
            inside = 0 <= u <= 1 and v <= 0.85         # original photo area (its bottom 15% fades out)
            if inside:
                continue
            ju, jv = u + rng.uniform(-STEP, STEP), v + rng.uniform(-STEP, STEP) / aspect
            d = np.array([ju - vp[0], (jv - vp[1]) * aspect])   # in image-width units, isotropic
            dist = np.hypot(*d)
            above = jv < vp[1]
            # wings above the horizon thin out upward; ground keeps the tattoo's coverage
            p = coverage * 2.2 * (np.clip(1 - (vp[1] - jv) / (vp[1] - V_RANGE[0]), 0, 1) if above else 1.0)
            if rng.random() > p:
                continue
            piece = pieces[rng.integers(len(pieces))]
            scale = (1.0 + 0.9 * dist) * rng.uniform(0.8, 1.2)
            ang = np.arctan2(d[1], d[0]) if not above else rng.normal(0, 0.15) + (0 if d[0] > 0 else np.pi)
            c, s = np.cos(ang), np.sin(ang)
            q = piece * scale @ np.array([[c, -s], [s, c]]).T
            # a stroke scaled up covers scale^2 more area: add points so its density matches the photo's
            k = int(np.clip(round(1.5 * scale ** 2), 1, 3))
            q = np.repeat(q, k, 0) + rng.uniform(-0.5, 0.5, (len(q) * k, 2)) * scale
            new_uv.append(np.stack([ju + q[:, 0] / w, jv + q[:, 1] / h], 1))
            new_a.append((rng.uniform(0.25, 0.7, len(q)) * 255).astype(np.uint8))

    uv2 = np.vstack([uv] + new_uv).astype(np.float32)
    a2 = np.concatenate([alpha] + new_a)
    write(dst, uv2, a2, aspect, dome_v)
    print("strokes", len(pieces), "points", n, "->", len(uv2))

    if len(sys.argv) > 4:
        # Filled dome for the "sun" variant: same arch as backdrop.py, packed with points.
        cx, a, top, base = 225, 58.5, 20, 108
        k = 14000
        x = rng.uniform(cx - a, cx + a, k * 2)
        y = rng.uniform(top, base, k * 2)
        dy = np.clip((top + a - y) / a, 0, 1)
        half = np.where(y < top + a, a * np.sqrt(1 - dy ** 2), a)
        ok = np.abs(x - cx) <= half
        duv = np.stack([x[ok] / w, y[ok] / h], 1).astype(np.float32)
        da = np.full(len(duv), 255, np.uint8)  # 255 marks dome points: the shader draws them at full strength
        write(sys.argv[4], duv, da, aspect, dome_v)
        print("dome points", len(duv))


def write(path, uv, a, aspect, dome_v):
    lo, hi = uv.min(0), uv.max(0)
    q16 = np.round((uv - lo) / (hi - lo) * 65535).astype(np.uint16)
    with open(path, "wb") as f:
        f.write(struct.pack("<Iffffff", len(uv), aspect, dome_v, lo[0], hi[0], lo[1], hi[1]))
        f.write(q16.tobytes())
        f.write(a.tobytes())


if __name__ == "__main__":
    main()
