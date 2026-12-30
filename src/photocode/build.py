"""Turn an image and options into HTML, SVG or JSON."""
import json
import random
import re
import string
from pathlib import Path

import numpy as np

from . import core

WEB = Path(__file__).parent / "web"
ANIMATIONS = {
    "flow": "dots appear and flow along arcs",
    "lissajous": "trigonometric paths from a rose curve",
    "rain": "characters fall and lock in",
    "vortex": "logarithmic spiral assembly",
    "flowfield": "curl-noise silk; the pointer parts it",
    "glitch": "RGB split and slice bursts on click",
    "ripple": "liquid ripple reveal; click for rings",
    "contour": "architectural outline drawing, then fill",
    "constellation": "linked nodes with a magnetic pointer",
    "depth": "2.5D tilt and relight",
    "sandpour": "falls like sand; double-click to pour again",
    "ribbon": "folding vertical ribbons",
    "halftone": "halftone dots with a focusing pointer",
    "echo": "drag the object and it leaves echoes",
    "bloom": "dark to light bloom from the centre",
}
AUTO = {"dots": "flow", "math": "lissajous", "text": "rain"}
STRIDE = {"dots": 4, "math": 7, "text": 7}
EFFECTS = {"sway", "wave", "pulse", "repel", "attract"}


class UserError(ValueError):
    """A problem the user can fix; shown without a traceback."""


def script_safe(js):
    return re.sub(r"</(script)", r"<\\/\1", js, flags=re.I)


def animation_source(name):
    """(registry name or None, JavaScript) for a preset name or a .js file."""
    if name.endswith(".js"):
        path = Path(name)
        if not path.is_file():
            raise UserError(f"animation file not found: {name}")
        return None, path.read_text(encoding="utf-8")
    if name not in ANIMATIONS:
        raise UserError(f"unknown animation '{name}'; run: photocode list")
    return name, (WEB / "animations" / f"{name}.js").read_text(encoding="utf-8")


def page(data, js):
    html = (WEB / "template.html").read_text(encoding="utf-8")
    runtime = (WEB / "runtime.js").read_text(encoding="utf-8")
    payload = json.dumps(data, separators=(",", ":")).replace("<", "\\u003c")
    parts = {"__RUNTIME__": runtime, "__ANIMATION__": script_safe(js), "__DATA__": payload}
    return re.sub("|".join(parts), lambda m: parts[m.group()], html)


def build(source, out, *, fmt="html", style="dots", animation="auto", charset="alnum",
          text=None, effects=(), idle=False, duration=None, background="#0d0f14",
          seed=1, target="auto", stride=None, palette=8, max_side=640,
          max_particles=9000, alpha_min=128, tolerance=32.0, epsilon=0.8, vivid=1.0):
    stride = STRIDE[style] if stride is None else stride
    if stride < 1 or max_side < 1 or not 1 <= max_particles <= 10000:
        raise UserError("stride and max-side must be >= 1; max-particles 1..10000")
    if not 2 <= palette <= 32:
        raise UserError("palette must be 2..32")
    if duration is not None and duration <= 0:
        raise UserError("duration must be above 0")
    if set(effects) - EFFECTS:
        raise UserError("effects must come from: " + ",".join(sorted(EFFECTS)))
    if not re.fullmatch(r"#[0-9a-fA-F]{6}", background):
        raise UserError("background must look like #0d0f14")

    rgba = core.load(source, max_side, vivid)
    h, w = rgba.shape[:2]
    mask = core.foreground(rgba, target, alpha_min, tolerance)
    if not mask.any():
        raise UserError("nothing left; try --target all or a lower --tolerance")
    colours, labels = core.quantize(rgba[..., :3][mask], palette)
    summary = {"output": str(out), "size": [w, h], "coverage": round(float(mask.mean()), 3),
               "palette": core.hexes(colours)}

    if fmt == "svg":
        result, summary["count"] = core.to_svg(mask, labels, colours, epsilon)
    else:
        while True:
            grid = core.cells(rgba, mask, stride)
            if len(grid) <= max_particles:
                break
            stride += 1
        if not grid:
            raise UserError("no particles; lower --stride")
        chars = None
        if style == "text":
            pool = {"alpha": string.ascii_uppercase, "numeric": string.digits,
                    "alnum": string.ascii_uppercase + string.digits}[charset]
            if text is not None:
                chars = "".join(text.split())
                if not chars:
                    raise UserError("--text is blank")
            else:
                rng = random.Random(seed)
                chars = "".join(rng.choice(pool) for _ in grid)
        points = core.particles(grid, stride, style, chars, seed)
        name, js = animation_source(AUTO[style] if animation == "auto" else animation)
        data = {"width": w, "height": h, "stride": stride, "style": style,
                "animation": name, "effects": list(effects), "idle": idle,
                "duration": duration, "background": background, "seed": seed,
                "points": points}
        if name == "contour":
            data["paths"] = core.paths(mask, labels, colours, epsilon)
        result = (json.dumps(data, separators=(",", ":")) if fmt == "json"
                  else page(data, js))
        summary.update(count=len(points), stride=stride, style=style,
                       animation=name or Path(animation).name)

    Path(out).write_text(result, encoding="utf-8")
    summary["bytes"] = Path(out).stat().st_size
    return summary
