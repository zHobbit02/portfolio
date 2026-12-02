"""Replace the helmet-like hair shell of the point cloud with procedural curls (coiled strands).

Reads and writes the format of scripts/pointcloud.py. Run after it:
python scripts/curls.py public/models/victor-points.bin public/models/victor-points.bin
"""
import struct
import sys

import numpy as np

from face_from_photo import in_face, to_photo

rng = np.random.default_rng(11)


def read(path):
    buf = open(path, "rb").read()
    n = struct.unpack("<I", buf[:4])[0]
    pos = np.frombuffer(buf, np.float32, n * 3, 4).reshape(-1, 3).copy()
    lum = np.frombuffer(buf, np.uint8, n, 4 + n * 12).copy()
    nor = np.frombuffer(buf, np.int8, n * 3, 4 + n * 13).reshape(-1, 3).astype(np.float32) / 127
    return pos, lum, nor


def write(path, pos, lum, nor):
    with open(path, "wb") as f:
        f.write(struct.pack("<I", len(pos)))
        f.write(pos.astype(np.float32).tobytes())
        f.write(lum.astype(np.uint8).tobytes())
        f.write((nor * 127).round().clip(-127, 127).astype(np.int8).tobytes())


def hair_mask(p):
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    top = y > 0.68
    back = (z < 0.18) & (y > 0.40)
    sides = (np.abs(x) > 0.27) & (y > 0.50)
    return (y > 0.12) & (top | back | sides)


def not_face(p, nor):
    X, Y = to_photo(p[:, 0], p[:, 1])
    return ~((nor[:, 2] > 0.15) & in_face(X, Y))


def basis(d):
    a = np.where(np.abs(d[:, 1:2]) < 0.9, np.array([[0, 1, 0]]), np.array([[1, 0, 0]]))
    u = np.cross(d, a)
    u /= np.linalg.norm(u, axis=1, keepdims=True)
    return u, np.cross(d, u)


def curls(seeds, normals, per=56):
    k = len(seeds)
    d = normals / (np.linalg.norm(normals, axis=1, keepdims=True) + 1e-6)
    # Lean strands a little outward and down so the silhouette reads as volume, not a cap.
    d = d + rng.normal(0, 0.22, d.shape) + np.array([0, -0.3, 0])
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    u, v = basis(d)
    length = rng.uniform(0.03, 0.07, (k, 1))
    radius = rng.uniform(0.02, 0.034, (k, 1))
    turns = rng.uniform(1.8, 2.8, (k, 1))
    phase = rng.uniform(0, 2 * np.pi, (k, 1))
    t = np.linspace(0, 1, per)[None, :]
    th = phase + t * turns * 2 * np.pi
    radial = np.cos(th)[..., None] * u[:, None] + np.sin(th)[..., None] * v[:, None]
    pos = seeds[:, None] + d[:, None] * (t * length - 0.025)[..., None] + radial * (radius * (0.6 + 0.4 * t))[..., None]
    pos += rng.normal(0, 0.0012, pos.shape)
    nor = radial * 0.65 + d[:, None] * 0.35
    nor /= np.linalg.norm(nor, axis=2, keepdims=True)
    # Highlight on the outer arc of each coil so the curls read under the cursor light.
    lum = 90 + 165 * np.clip(np.cos(th - phase), 0, 1) ** 2
    return pos.reshape(-1, 3), lum.reshape(-1), nor.reshape(-1, 3)


def main():
    src, dst = sys.argv[1], sys.argv[2]
    pos, lum, nor = read(src)
    hair = hair_mask(pos) & not_face(pos, nor)
    keep = ~hair | (rng.random(len(pos)) < 0.18)
    idx = np.flatnonzero(hair)
    seeds = rng.choice(idx, size=min(900, len(idx)), replace=False)
    cp, cl, cn = curls(pos[seeds], nor[seeds])
    out = (np.vstack([pos[keep], cp]), np.concatenate([lum[keep], cl]), np.vstack([nor[keep], cn]))
    write(dst, *out)
    print("hair points", hair.sum(), "-> kept", (hair & keep).sum(), "+ curls", len(cp), "total", len(out[0]))


if __name__ == "__main__":
    main()
