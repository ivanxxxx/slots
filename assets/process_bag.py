#!/usr/bin/env python3
"""Process the fortune-bag source image:
1. Remove the baked-in white/gray checkerboard background -> transparent.
2. Produce green / red / purple color variants (recolor the red bag body,
   keep the gold coins, ingots and the 福 medallion).
Outputs PNGs into slots/assets/ for base64 embedding.
"""
import sys
from collections import deque
import numpy as np
from PIL import Image

SRC = sys.argv[1] if len(sys.argv) > 1 else \
    "media/inbound/openclaw-staged-af207cb0-f882-4bec-8da4-53c5d889132f/input-图片---88c7a456-f895-4bb4-bd09-c5a6eae1b7d6.png"
OUT = "slots/assets"

im = Image.open(SRC).convert("RGBA")
W, H = im.size
a = np.array(im).astype(np.float32) / 255.0
rgb = a[..., :3]
alpha = a[..., 3]

# ---- vectorized RGB -> HSV ----
mx = rgb.max(axis=2)
mn = rgb.min(axis=2)
diff = mx - mn
hue = np.zeros((H, W), np.float32)
sat = np.zeros((H, W), np.float32)
val = mx
nz = diff > 1e-6
# hue computation
r_is_max = nz & (mx == rgb[..., 0])
g_is_max = nz & (mx == rgb[..., 1]) & ~r_is_max
b_is_max = nz & ~r_is_max & ~g_is_max
hue[r_is_max] = ((rgb[..., 1] - rgb[..., 2])[r_is_max] / diff[r_is_max]) % 6
hue[g_is_max] = ((rgb[..., 2] - rgb[..., 0])[g_is_max] / diff[g_is_max]) + 2
hue[b_is_max] = ((rgb[..., 0] - rgb[..., 1])[b_is_max] / diff[b_is_max]) + 4
hue = hue / 6.0  # normalize to [0,1)
sat[nz] = diff[nz] / mx[nz]

# ---- background candidate: low saturation + high value (white / light gray) ----
bg_candidate = (sat < 0.16) & (val > 0.84)

# ---- flood fill from all edges over background candidates ----
visited = np.zeros((H, W), bool)
dq = deque()
for x in range(W):
    for y in (0, H - 1):
        if bg_candidate[y, x] and not visited[y, x]:
            visited[y, x] = True; dq.append((y, x))
for y in range(H):
    for x in (0, W - 1):
        if bg_candidate[y, x] and not visited[y, x]:
            visited[y, x] = True; dq.append((y, x))
while dq:
    y, x = dq.popleft()
    for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
        ny, nx = y + dy, x + dx
        if 0 <= ny < H and 0 <= nx < W and not visited[ny, nx] and bg_candidate[ny, nx]:
            visited[ny, nx] = True; dq.append((ny, nx))

bg_mask = visited  # connected background region
print(f"background pixels removed: {bg_mask.sum()} / {H*W}")

# ---- helper: HSV -> RGB (vectorized) ----
def hsv_to_rgb(h, s, v):
    i = np.floor(h * 6).astype(int) % 6
    f = h * 6 - np.floor(h * 6)
    p = v * (1 - s)
    q = v * (1 - f * s)
    t = v * (1 - (1 - f) * s)
    r = np.zeros_like(h); g = np.zeros_like(h); b = np.zeros_like(h)
    conds = [
        (i == 0, v, t, p), (i == 1, q, v, p), (i == 2, p, v, t),
        (i == 3, p, q, v), (i == 4, t, p, v), (i == 5, v, p, q),
    ]
    for c, rr, gg, bb in conds:
        r = np.where(c, rr, r); g = np.where(c, gg, g); b = np.where(c, bb, b)
    return np.stack([r, g, b], axis=2)

# ---- recolor: shift red-hue pixels to target hue ----
def recolor(target_hue, sat_boost=1.0, val_boost=1.0):
    # red bag body: hue near 0 (wrap), reasonably saturated, not too dark
    red_mask = ((hue < 0.055) | (hue > 0.945)) & (sat > 0.30) & (val > 0.10)
    out = rgb.copy()
    new_h = np.where(red_mask, target_hue, hue)
    new_s = np.where(red_mask, np.clip(sat * sat_boost, 0, 1), sat)
    new_v = np.where(red_mask, np.clip(val * val_boost, 0, 1), val)
    out = hsv_to_rgb(new_h, new_s, new_v)
    # blend: keep original where not red
    res = np.where(red_mask[..., None], out, rgb)
    return res, red_mask

def save_variant(name, rgb_img):
    out = np.zeros((H, W, 4), np.float32)
    out[..., :3] = np.clip(rgb_img, 0, 1)
    out[..., 3] = np.where(bg_mask, 0.0, alpha)
    img = Image.fromarray((out * 255).astype(np.uint8), "RGBA")
    path = f"{OUT}/{name}.png"
    img.save(path)
    # WebP q90 is ~6x smaller than PNG and is what gets embedded into index.html
    webp_path = f"{OUT}/{name}.webp"
    img.save(webp_path, "WEBP", quality=90, method=6)
    print(f"saved {path} + {webp_path}  size={img.size}")
    return path

# red = original colors, background removed
save_variant("bag_red", rgb)
# green
g_rgb, g_mask = recolor(0.34, sat_boost=1.05, val_boost=1.02)
save_variant("bag_green", g_rgb)
print(f"  green recolored px: {g_mask.sum()}")
# purple
p_rgb, p_mask = recolor(0.79, sat_boost=1.02, val_boost=1.03)
save_variant("bag_purple", p_rgb)
print(f"  purple recolored px: {p_mask.sum()}")

# ---- also save a downscaled preview for quick visual check ----
for name in ("bag_red", "bag_green", "bag_purple"):
    img = Image.open(f"{OUT}/{name}.png")
    img.thumbnail((120, 160))
    img.save(f"{OUT}/preview_{name}.png")
print("done")