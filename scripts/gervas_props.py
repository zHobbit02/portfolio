"""Pack the Gervas Face accessory models (gervas-face/assets/props/index.js) into one compact binary.

Output (little-endian): uint8 propCount; per prop: uint8 idLen, id (ascii), uint16 res, uint32 count,
then count * (int8 x, y, z grid units, uint8 shade, int8 nx, ny, nz scaled by 127).

python scripts/gervas_props.py "<path>/gervas-face/assets/props/index.js" public/models/gervas-props.bin
"""
import json
import struct
import sys

import numpy as np


def main():
    src, dst = sys.argv[1], sys.argv[2]
    text = open(src, encoding="utf-8").read()
    data = json.loads(text[text.index("{"): text.rindex("}") + 1])
    out = bytearray(struct.pack("<B", len(data)))
    for pid, prop in data.items():
        res, vox = prop["res"], prop["voxels"]
        a = np.array([v if len(v) >= 7 else v + [0, 0, 1][len(v) - 4:] for v in vox], dtype=np.float64)
        g = np.round(a[:, :3] * res)
        assert np.abs(g).max() <= 127, pid
        rec = np.zeros(len(a), dtype=[("g", np.int8, 3), ("s", np.uint8), ("n", np.int8, 3)])
        rec["g"] = g.astype(np.int8)
        rec["s"] = np.clip(np.round(a[:, 3] * 255), 0, 255).astype(np.uint8)
        rec["n"] = np.clip(np.round(a[:, 4:7] * 127), -127, 127).astype(np.int8)
        out += struct.pack("<B", len(pid)) + pid.encode() + struct.pack("<HI", res, len(a)) + rec.tobytes()
        print(pid, res, len(a))
    open(dst, "wb").write(out)
    print("bytes", len(out))


if __name__ == "__main__":
    main()
