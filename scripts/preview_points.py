"""Offline preview of the point cloud with the same shading as the hero shader (for tuning).

python scripts/preview_points.py public/models/victor-points.bin out.png [yaw]
"""
import struct
import sys

import numpy as np
from PIL import Image


def main():
    src, dst = sys.argv[1], sys.argv[2]
    yaw = float(sys.argv[3]) if len(sys.argv) > 3 else 0.0
    buf = open(src, "rb").read()
    n = struct.unpack("<I", buf[:4])[0]
    p = np.frombuffer(buf, np.float32, n * 3, 4).reshape(-1, 3)
    lum = np.frombuffer(buf, np.uint8, n, 4 + n * 12) / 255
    nor = np.frombuffer(buf, np.int8, n * 3, 4 + n * 13).reshape(-1, 3) / 127
    c, s = np.cos(yaw), np.sin(yaw)
    R = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    p, nor = p @ R.T, nor @ R.T
    head = p[:, 1] > 0.05
    p, lum, nor = p[head], lum[head], nor[head]
    L = np.array([-0.2, 0.35, 1.1]); L /= np.linalg.norm(L)
    shade = np.clip(nor @ L, 0, 1)
    ink = np.clip(0.75 * lum + 0.55 * shade, 0, 1)
    face = np.clip((nor[:, 2] + 0.05) / 0.4, 0, 1)
    a = (0.08 + 0.92 * ink ** 2) * face
    W = H = 1200
    img = np.zeros((H, W, 3)); img[:] = 12 / 255
    sc = H * 0.95
    x = (W / 2 + p[:, 0] * sc).astype(int)
    y = (H * 1.05 - (p[:, 1]) * sc).astype(int)
    order = np.argsort(p[:, 2])
    red = np.array([227, 38, 47]) / 255
    for i in order:
        xi, yi = x[i], y[i]
        if 1 <= xi < W - 1 and 1 <= yi < H - 1:
            img[yi:yi + 2, xi:xi + 2] = img[yi:yi + 2, xi:xi + 2] * (1 - a[i]) + red * a[i]
    Image.fromarray((img * 255).astype(np.uint8)).save(dst)


if __name__ == "__main__":
    main()
