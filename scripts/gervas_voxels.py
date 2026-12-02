"""Pack the Gervas Face voxel head (gervas-face/assets/voxels.js) into a compact binary for the site.

Input voxels: [x, y, z, shade, nx, ny, nz], x/y/z on a 1/res grid.
Output (little-endian): uint32 count, uint16 res, then per voxel int8 x, y, z (grid units), uint8 shade,
int8 nx, ny, nz (scaled by 127).

python scripts/gervas_voxels.py "<path>/gervas-face/assets/voxels.js" public/models/gervas-voxels.bin
"""
import json
import struct
import sys

import numpy as np


def main():
    src, dst = sys.argv[1], sys.argv[2]
    text = open(src, encoding="utf-8").read()
    data = json.loads(text[text.index("{"): text.rindex("}") + 1])
    res, vox = data["res"], data["voxels"]
    a = np.array([v + [0, 0, 1][len(v) - 4:] if len(v) < 7 else v for v in vox], dtype=np.float64)
    grid = np.round(a[:, :3] * res).astype(np.int8)
    shade = np.clip(np.round(a[:, 3] * 255), 0, 255).astype(np.uint8)
    nrm = np.clip(np.round(a[:, 4:7] * 127), -127, 127).astype(np.int8)
    rec = np.zeros(len(a), dtype=[("g", np.int8, 3), ("s", np.uint8), ("n", np.int8, 3)])
    rec["g"], rec["s"], rec["n"] = grid, shade, nrm
    with open(dst, "wb") as f:
        f.write(struct.pack("<IH", len(a), res))
        f.write(rec.tobytes())
    print("voxels", len(a), "res", res, "bytes", 6 + rec.nbytes)


if __name__ == "__main__":
    main()
