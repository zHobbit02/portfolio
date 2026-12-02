"""Low-poly version of the TRELLIS bust: decimate, one flat colour per face, preview render.

Usage: python scripts/lowpoly.py assets-src/trellis-v1.glb assets-src/lowpoly 3000 1500 800
"""
import sys
from pathlib import Path

import fast_simplification
import numpy as np
import trimesh
from PIL import Image, ImageDraw


def load_mesh(path):
    scene = trimesh.load(path)
    geoms = list(scene.geometry.values()) if isinstance(scene, trimesh.Scene) else [scene]
    return geoms[0]


def face_colours(mesh, faces_new, verts_new):
    """Colour each new face by sampling the original texture at the nearest original surface point."""
    centroids = verts_new[faces_new].mean(axis=1)
    orig_c = mesh.triangles_center
    tri_id = np.concatenate([
        np.argmin(((chunk[:, None, :] - orig_c[None]) ** 2).sum(-1), axis=1)
        for chunk in np.array_split(centroids, max(1, len(centroids) // 100))
    ])
    uv = mesh.visual.uv
    tex = np.asarray(mesh.visual.material.baseColorTexture.convert("RGB"))
    h, w = tex.shape[:2]
    uv_c = uv[mesh.faces[tri_id]].mean(axis=1)
    px = np.clip((uv_c[:, 0] * (w - 1)).astype(int), 0, w - 1)
    py = np.clip(((1 - uv_c[:, 1]) * (h - 1)).astype(int), 0, h - 1)
    return tex[py, px]


def render(verts, faces, colours, size=640, yaw=0.0):
    c, s = np.cos(yaw), np.sin(yaw)
    rot = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    v = (verts - verts.mean(axis=0)) @ rot.T
    scale = size * 0.42 / np.abs(v[:, :2]).max()
    tri = v[faces]
    normals = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    normals /= np.linalg.norm(normals, axis=1, keepdims=True) + 1e-9
    light = np.array([0.4, 0.6, 0.7]) / np.linalg.norm([0.4, 0.6, 0.7])
    # TRELLIS winding is not consistent: orient each normal toward the viewer (+z) before shading.
    normals *= np.where(normals[:, 2:3] < 0, -1, 1)
    shade = 0.45 + 0.55 * np.clip(normals @ light, 0, 1)
    img = Image.new("RGB", (size, size), (238, 236, 230))
    draw = ImageDraw.Draw(img)
    for i in np.argsort(tri[:, :, 2].mean(axis=1)):
        pts = [(size / 2 + p[0] * scale, size / 2 - p[1] * scale) for p in tri[i]]
        col = tuple(int(x) for x in np.clip(colours[i] * shade[i], 0, 255))
        draw.polygon(pts, fill=col)
    return img


def main():
    src, out_dir, *targets = sys.argv[1:]
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    mesh = load_mesh(src)
    print("original faces", len(mesh.faces))
    for t in map(int, targets):
        ratio = 1 - t / len(mesh.faces)
        v2, f2 = fast_simplification.simplify(mesh.vertices, mesh.faces, target_reduction=ratio)
        cols = face_colours(mesh, f2, v2).astype(float)
        flat = trimesh.Trimesh(v2[f2].reshape(-1, 3), np.arange(len(f2) * 3).reshape(-1, 3), process=False)
        flat.visual = trimesh.visual.ColorVisuals(flat, face_colors=np.c_[cols, np.full(len(cols), 255)].astype(np.uint8))
        flat.export(out / f"lowpoly-{t}.glb")
        views = [render(v2, f2, cols, yaw=a) for a in (0.0, 0.6, 1.4)]
        sheet = Image.new("RGB", (640 * 3, 640))
        for k, im in enumerate(views):
            sheet.paste(im, (640 * k, 0))
        sheet.save(out / f"lowpoly-{t}.jpg", quality=88)
        print(t, "faces ->", len(f2))


if __name__ == "__main__":
    main()
