"""Measures exported maps. Usage: python3 check.py <export-dir> [name ...]   (needs numpy and Pillow)
Each folder <export-dir>/<name>/ holds <name>_{albedo,orm,normal,...}.png. Exits 1 if a limit is broken."""
import os, sys
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
root = sys.argv[1]; names = sys.argv[2:] or sorted(os.listdir(root)); bad = 0
def seam(a, axis):
    """Height step across the wrap edge divided by the largest step between neighbours inside the sheet; above 1 means a seam."""
    a = np.moveaxis(a, axis, 0); step = np.abs(np.diff(a, axis=0)).mean(1)
    return (np.abs(a[0] - a[-1]).mean() + .2) / (step.max() + .2)
for n in names:
    load = lambda k, m: np.asarray(Image.open(f"{root}/{n}/{n}_{k}.png").convert(m)).astype(np.float32)
    al = load("albedo", "RGBA"); orm = load("orm", "RGB"); nr = load("normal", "RGB")
    solid = al[..., 3] > 127; rgb = al[..., :3]; lum = rgb @ np.float32([.2126, .7152, .0722]); met = orm[..., 2]
    di = solid & (met < 25); me = solid & (met > 230)
    p = lambda m: "-" if m.sum() < 1000 else "%d-%d" % tuple(np.percentile(lum[m], [.5, 99.5]))
    low = 0 if di.sum() < 1000 else np.percentile(lum[di], .5); high = 0 if di.sum() < 1000 else np.percentile(lum[di], 99.5)
    binary = 100 * (di.sum() + me.sum()) / solid.sum()
    v = nr / 127.5 - 1; ln = np.linalg.norm(v, axis=2)[solid]; up = (v[..., 2][solid] > 0).mean() * 100
    hg = load("heightmap", "RGB")[..., 0]; su = seam(hg, 1); sv = seam(hg, 0)
    ok = low >= 28 and high <= 243 and binary > 97 and abs(ln.mean() - 1) < .02 and su <= 1
    bad |= not ok
    print(f"{'ok  ' if ok else 'FAIL'} {n:20s} {al.shape[1]}px  dielectric sRGB {p(di):8s} metal sRGB {p(me):8s} metallic is 0/1 on {binary:.1f}%  metal {100*me.sum()/solid.sum():.0f}%  rough {np.percentile(orm[...,1][solid],1)/255:.2f}-{np.percentile(orm[...,1][solid],99)/255:.2f}  |n| {ln.mean():.3f} up {up:.1f}%  seam U {su:.2f} V {sv:.2f}  cover {solid.mean()*100:.0f}%")
sys.exit(int(bad))
