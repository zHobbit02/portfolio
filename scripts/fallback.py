"""Static fallback image of the bust (shown when WebGL or the point file is unavailable).

python scripts/fallback.py public/models/victor-points.bin public/models/victor-fallback.webp
"""
import sys

import numpy as np
from PIL import Image

from face_from_photo import read


def main():
    pos, lum, nor = read(sys.argv[1])
    keep = nor[:, 2] > 0.05
    p, l, n = pos[keep], lum[keep] / 255, nor[keep]
    L = np.array([-0.2, 0.35, 1.1]); L /= np.linalg.norm(L)
    ink = np.clip(0.75 * l + 0.55 * np.clip(n @ L, 0, 1), 0, 1)
    a = 0.08 + 0.92 * ink ** 2
    W, H = 900, 1100
    img = np.zeros((H, W, 3)); img[:] = 12 / 255
    s = H * 0.46
    x = (W / 2 + p[:, 0] * s).astype(int)
    y = (H * 0.5 - (p[:, 1] - 0.12) * s).astype(int)
    red = np.array([227, 38, 47]) / 255
    for i in np.argsort(p[:, 2]):
        if 0 <= x[i] < W and 0 <= y[i] < H:
            img[y[i], x[i]] = img[y[i], x[i]] * (1 - a[i]) + red * a[i]
    Image.fromarray((img * 255).astype(np.uint8)).save(sys.argv[2], quality=82)


if __name__ == "__main__":
    main()
