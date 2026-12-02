"""Rebuild the face of the point cloud from the frontal photo (TRELLIS geometry there is crooked).

Each photo pixel inside the face ellipse becomes points whose brightness is the photo and whose depth
comes from the model's front surface. Model points that covered the face are removed.
Format: see scripts/pointcloud.py.

python scripts/face_from_photo.py in.bin assets-src/trellis-pre.png out.bin
"""
import struct
import sys

import numpy as np
from PIL import Image
from scipy.interpolate import griddata

rng = np.random.default_rng(5)
SIZE = 518
# Photo pixel <-> model coordinates, fitted on shoulders, hair top and chin (see assets-src/align.png).
FACE = dict(cx=248, cy=168, rx=54, ry=76)


def to_photo(x, y):
    px, py = (x + 1) / 2 * SIZE, (1 - y) / 2 * SIZE
    return 0.95 * px + 10, 42 + (py - 5) * 0.898


def to_model(X, Y):
    px, py = (X - 10) / 0.95, (Y - 42) / 0.898 + 5
    return px / SIZE * 2 - 1, 1 - py / SIZE * 2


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


def in_face(X, Y):
    return ((X - FACE["cx"]) / FACE["rx"]) ** 2 + ((Y - FACE["cy"]) / FACE["ry"]) ** 2 <= 1


def main():
    src, photo_path, dst = sys.argv[1:4]
    pos, lum, nor = read(src)
    photo = np.asarray(Image.open(photo_path).convert("L"), dtype=np.float32)

    X, Y = to_photo(pos[:, 0], pos[:, 1])
    front = (nor[:, 2] > 0.15) & (pos[:, 1] > 0.1)
    covered = front & in_face(X, Y)

    # Front depth field from the model's front-facing points near the face.
    ref = front & in_face((X - FACE["cx"]) * 0.8 + FACE["cx"], (Y - FACE["cy"]) * 0.8 + FACE["cy"])
    ref = front & (((X - FACE["cx"]) / (FACE["rx"] * 1.4)) ** 2 + ((Y - FACE["cy"]) / (FACE["ry"] * 1.3)) ** 2 <= 1)

    # Two jittered samples per photo pixel inside the face ellipse.
    ys, xs = np.mgrid[0:SIZE, 0:SIZE]
    m = in_face(xs, ys)
    sx = np.repeat(xs[m], 2) + rng.uniform(-0.5, 0.5, m.sum() * 2)
    sy = np.repeat(ys[m], 2) + rng.uniform(-0.5, 0.5, m.sum() * 2)
    mx, my = to_model(sx, sy)
    mz = griddata(pos[ref][:, :2], pos[ref][:, 2], (mx, my), method="linear")
    near = griddata(pos[ref][:, :2], pos[ref][:, 2], (mx, my), method="nearest")
    mz = np.where(np.isnan(mz), near, mz)

    g = photo[sy.clip(0, SIZE - 1).astype(int), sx.clip(0, SIZE - 1).astype(int)]
    lo, hi = np.percentile(g, [2, 98])
    face_lum = np.clip((g - lo) / max(hi - lo, 1) * 255, 0, 255)

    # Normals from the depth field gradient.
    eps = 0.01
    dzx = griddata(pos[ref][:, :2], pos[ref][:, 2], (mx + eps, my), method="nearest") - near
    dzy = griddata(pos[ref][:, :2], pos[ref][:, 2], (mx, my + eps), method="nearest") - near
    fn = np.stack([-dzx / eps, -dzy / eps, np.ones_like(mx)], axis=1)
    fn /= np.linalg.norm(fn, axis=1, keepdims=True)

    fp = np.stack([mx, my, mz], axis=1)
    keep = ~covered
    write(dst, np.vstack([pos[keep], fp]), np.concatenate([lum[keep], face_lum]), np.vstack([nor[keep], fn]))
    print("removed", covered.sum(), "added face", len(fp))


if __name__ == "__main__":
    main()
