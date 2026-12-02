"""Offline preview of city3d.bin through the hero camera (for tuning composition).

python scripts/preview_city.py public/models/city3d.bin out.png [cam_y cam_z look_y fov]
"""
import struct
import sys

import numpy as np
from PIL import Image


def main():
    buf = open(sys.argv[1], "rb").read()
    n, *b = struct.unpack("<I6f", buf[:28])
    q = np.frombuffer(buf, np.uint16, n * 3, 28).reshape(-1, 3).astype(np.float32) / 65535
    lo, hi = np.array(b[0::2]), np.array(b[1::2])
    p = lo + q * (hi - lo)
    tag = np.frombuffer(buf, np.uint8, n, 28 + n * 6)
    cy, cz, ly, fov = map(float, sys.argv[3:7]) if len(sys.argv) > 6 else (4.5, 9.5, 0.5, 35)
    W, H = 1280, 600
    eye = np.array([0, cy, cz]); f = np.array([0, ly, 0]) - eye; f /= np.linalg.norm(f)
    r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f)
    v = p - eye
    x, y, z = v @ r, v @ u, v @ f
    k = 1 / np.tan(np.radians(fov) / 2)
    sx = (x / z * k / (W / H) * 0.5 + 0.5) * W
    sy = (0.5 - y / z * k * 0.5) * H
    ok = (z > 0.1) & (sx >= 0) & (sx < W) & (sy >= 0) & (sy < H)
    img = np.zeros((H, W, 3))
    land = (tag != 255) & ok
    dome = (tag == 255) & ok
    np.add.at(img[:, :, 0], (sy[land].astype(int), sx[land].astype(int)), tag[land] / 255 * 0.25)
    np.add.at(img[:, :, 1], (sy[dome].astype(int), sx[dome].astype(int)), 0.5)
    out = np.clip(np.stack([img[:, :, 0] + img[:, :, 1], img[:, :, 0] * 0.2, img[:, :, 0] * 0.2], 2), 0, 1)
    Image.fromarray((out * 255).astype(np.uint8)).save(sys.argv[2])


if __name__ == "__main__":
    main()
