"""Pixel work: load, isolate, sample and trace. Deterministic and offline."""
import random

import numpy as np
from PIL import Image, ImageEnhance, ImageOps

def load(path, max_side, vivid=1.0):
    """RGBA array whose longest side is max_side (small images are enlarged)."""
    img = ImageOps.exif_transpose(Image.open(path)).convert("RGBA")
    k = max_side / max(img.size)
    img = img.resize((max(1, round(img.width * k)), max(1, round(img.height * k))),
                     Image.LANCZOS)
    if vivid != 1.0:
        rgb = ImageEnhance.Color(img.convert("RGB")).enhance(vivid)
        rgb = ImageEnhance.Contrast(rgb).enhance(1 + (vivid - 1) * 0.25)
        rgb.putalpha(img.getchannel("A"))
        img = rgb
    return np.array(img)


def foreground(rgba, target, alpha_min, tolerance):
    mask = rgba[..., 3] >= alpha_min
    if target == "all" or not mask.all():      # real transparency is trusted
        return mask
    rgb = rgba[..., :3].astype(np.float32)
    border = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
    close = np.linalg.norm(rgb - np.median(border, axis=0), axis=2) <= tolerance
    # remove only background-coloured pixels connected to the edge
    bg = np.zeros_like(close)
    bg[0], bg[-1], bg[:, 0], bg[:, -1] = close[0], close[-1], close[:, 0], close[:, -1]
    while True:
        grown = bg.copy()
        grown[1:] |= bg[:-1]; grown[:-1] |= bg[1:]
        grown[:, 1:] |= bg[:, :-1]; grown[:, :-1] |= bg[:, 1:]
        grown &= close
        if np.array_equal(grown, bg):
            return mask & ~bg
        bg = grown


def quantize(pixels, k, iterations=8):
    """Median-cut starting colours refined by k-means. No randomness."""
    strip = Image.fromarray(pixels.reshape(1, -1, 3))
    q = strip.quantize(colors=k, method=Image.Quantize.MEDIANCUT)
    used = sorted(i for _, i in q.getcolors())
    centres = np.array(q.getpalette(), np.float32).reshape(-1, 3)[used]
    data = pixels.astype(np.float32)

    def assign():
        dist = np.stack([((data - c) ** 2).sum(1) for c in centres])
        return dist.argmin(0)

    for _ in range(iterations):
        labels = assign()
        for i in range(len(centres)):
            if (labels == i).any():
                centres[i] = data[labels == i].mean(0)
    labels = assign()
    kept, labels = np.unique(labels, return_inverse=True)
    return centres[kept].round().astype(np.uint8), labels


def hexes(colours):
    return ["#%02x%02x%02x" % tuple(int(v) for v in c) for c in colours]


MATH = "+−×÷=≠≈≤≥±∓<>∑∏∫∮∂∇√∞∝πθλμσφωΔΩ∈∉∩∪⊂⊕⊗∧∨¬∀∃→↔°%!^()[]{}|/*"
TRIG = ["sin", "cos", "tan", "cot", "sec", "csc"]
DEFAULT_STRIDE = {"dots": 4, "math": 7, "text": 7}


def cells(rgba, mask, stride):
    """Grid cells at least 35% covered, so thin stems survive, each with its true average colour."""
    h, w = mask.shape
    pad = ((0, -h % stride), (0, -w % stride))
    m = np.pad(mask, pad).astype(np.float64)
    rgb = np.pad(rgba[..., :3], pad + ((0, 0),)).astype(np.float64) * m[..., None]
    rows, cols = m.shape[0] // stride, m.shape[1] // stride
    hits = m.reshape(rows, stride, cols, stride).sum((1, 3))
    total = rgb.reshape(rows, stride, cols, stride, 3).sum((1, 3))
    ys, xs = np.nonzero(hits >= stride * stride * 0.35)
    colour = (total[ys, xs] / hits[ys, xs, None]).round().astype(int)
    return [(int(x), int(y), c.tolist()) for x, y, c in zip(xs, ys, colour)]


def particles(grid, stride, style, chars, seed):
    """[x, y, r, g, b, glyph] per particle. A trig name spans three cells."""
    rng = random.Random(seed)
    out, i, n = [], 0, 0
    while i < len(grid):
        x, y, c = grid[i]
        glyph, span = "", 1
        run = grid[i:i + 3]
        if (style == "math" and len(run) == 3
                and all(q[1] == y and q[0] == x + k and max(abs(a - b) for a, b in zip(q[2], c)) < 24
                        for k, q in enumerate(run))
                and rng.random() < 0.18):
            glyph, span = rng.choice(TRIG), 3
            c = [round(sum(q[2][j] for q in run) / 3) for j in range(3)]
        elif style == "math":
            glyph = rng.choice(chars or MATH)
        elif style == "text":
            glyph = chars[n % len(chars)] if chars else ""
        out.append([(x + span / 2) * stride, (y + 0.5) * stride, *c, glyph])
        i += span
        n += 1
    return out


def to_svg(mask, labels, colours, epsilon):
    import cv2
    h, w = mask.shape
    index = np.full((h, w), -1)
    index[mask] = labels
    out, count = [], 0
    order = np.argsort(-np.bincount(labels, minlength=len(colours)))
    for i in order:
        layer = (index == i).astype(np.uint8)
        layer = cv2.resize(layer, (w * 4, h * 4), interpolation=cv2.INTER_NEAREST)
        contours, _ = cv2.findContours(layer, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
        d = ""
        for c in contours:
            p = cv2.approxPolyDP(c, epsilon * 4, True).reshape(-1, 2) / 4
            if len(p) > 2:
                d += "M" + "L".join(f"{x:g},{y:g}" for x, y in p) + "Z"
        if d:
            colour = hexes([colours[i]])[0]
            out.append(f'<path fill="{colour}" stroke="{colour}" stroke-width=".5" '
                       f'fill-rule="evenodd" d="{d}"/>')
            count += 1
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">'
           + "".join(out) + "</svg>")
    return svg, count


def paths(mask, labels, colours, epsilon):
    """Outlines per colour as [d, colour, length], longest first."""
    import cv2
    h, w = mask.shape
    index = np.full((h, w), -1)
    index[mask] = labels
    out = []
    for i, colour in enumerate(hexes(colours)):
        layer = (index == i).astype(np.uint8)
        contours, _ = cv2.findContours(layer, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
        for c in contours:
            p = cv2.approxPolyDP(c, epsilon, True).reshape(-1, 2)
            if len(p) > 2 and cv2.contourArea(c) >= 4:
                d = "M" + "L".join(f"{x},{y}" for x, y in p) + "Z"
                out.append([d, colour, round(float(cv2.arcLength(p, True)), 1)])
    return sorted(out, key=lambda q: -q[2])
