"""Sample the TRELLIS bust into a point cloud for the hero.

Output (little-endian): uint32 count, count * float32[3] positions, count * uint8 luminance,
count * int8[3] surface normals (scaled by 127).
Positions are centred and scaled so the bust is 2 units tall, +Y up, face toward +Z.

Usage: python scripts/pointcloud.py assets-src/trellis-v1.glb public/models/victor-points.bin 100000
"""
import struct
import sys

import numpy as np
import trimesh


def main():
    src, dst, count = sys.argv[1], sys.argv[2], int(sys.argv[3])
    scene = trimesh.load(src)
    mesh = list(scene.geometry.values())[0] if isinstance(scene, trimesh.Scene) else scene

    # Spend most points on the head: the face is what has to read. Neck sits at 56% of the height.
    ymin, ymax = mesh.bounds[0][1], mesh.bounds[1][1]
    neck = ymin + 0.56 * (ymax - ymin)
    weight = mesh.area_faces * np.where(mesh.triangles_center[:, 1] > neck, 4.0, 1.0)
    pts, face_idx = trimesh.sample.sample_surface(mesh, count, face_weight=weight, seed=7)

    # Luminance from the texture at each sample's barycentric UV.
    tri = mesh.triangles[face_idx]
    bary = trimesh.triangles.points_to_barycentric(tri, pts)
    uv = (mesh.visual.uv[mesh.faces[face_idx]] * bary[:, :, None]).sum(axis=1)
    tex = np.asarray(mesh.visual.material.baseColorTexture.convert("L"), dtype=np.float32)
    h, w = tex.shape
    px = np.clip((uv[:, 0] % 1) * (w - 1), 0, w - 1).astype(int)
    py = np.clip((1 - uv[:, 1] % 1) * (h - 1), 0, h - 1).astype(int)
    lum = tex[py, px]
    # Stretch contrast so features read as light/dark points.
    lo, hi = np.percentile(lum, [2, 98])
    lum = np.clip((lum - lo) / max(hi - lo, 1) * 255, 0, 255).astype(np.uint8)

    pts = pts - (pts.max(axis=0) + pts.min(axis=0)) / 2
    pts = pts / (pts[:, 1].max() - pts[:, 1].min()) * 2
    pts = pts.astype(np.float32)

    # TRELLIS winding is inconsistent: point each normal away from the bust's vertical axis.
    n = mesh.face_normals[face_idx]
    radial = pts * np.array([1, 0, 1])
    n = n * np.where((n * radial).sum(axis=1, keepdims=True) < 0, -1, 1)
    normals = (n * 127).round().clip(-127, 127).astype(np.int8)

    with open(dst, "wb") as f:
        f.write(struct.pack("<I", len(pts)))
        f.write(pts.tobytes())
        f.write(lum.tobytes())
        f.write(normals.tobytes())
    print("points", len(pts), "bounds", pts.min(axis=0).round(3), pts.max(axis=0).round(3))


if __name__ == "__main__":
    main()
