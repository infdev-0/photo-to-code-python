"""Command line: render, list, new, check."""
import argparse
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image

from .build import ANIMATIONS, WEB, UserError, build

STARTER = """// Custom animation. See CUSTOM_ANIMATIONS.md for the contract.
PTC.animation('%s', {
  duration: 2.0,
  frame(p, env) {
    const u = env.progress(p.delay);          // 0..1 for this particle
    const rest = 1 - env.ease(u);             // 1 at the start, 0 at home
    p.x = p.hx + rest * env.size * Math.cos(p.phase);
    p.y = p.hy + rest * env.size * Math.sin(p.phase);
    p.alpha = Math.min(1, u * 3);
  }
});
"""


def check(path):
    """Run an animation in Node and confirm it lands on the reconstruction."""
    node = shutil.which("node")
    if not node:
        raise UserError("check needs Node.js on PATH")
    if not Path(path).is_file():
        raise UserError(f"animation file not found: {path}")
    with tempfile.TemporaryDirectory() as tmp:
        src, out = Path(tmp, "in.png"), Path(tmp, "data.json")
        rgba = np.zeros((64, 64, 4), np.uint8)
        rgba[8:56, 8:56] = (200, 40, 40, 255)
        Image.fromarray(rgba).save(src)
        build(src, out, fmt="json", animation=str(path), max_side=64)
        run = subprocess.run([node, str(WEB / "check.js"), str(WEB / "runtime.js"),
                              str(Path(path).resolve()), str(out)],
                             capture_output=True, text=True, timeout=60)
    if run.returncode:
        raise UserError("check failed: " + (run.stderr or run.stdout).strip()[:600])
    return run.stdout.strip()


def parser():
    ap = argparse.ArgumentParser(prog="photocode", description=__doc__)
    sub = ap.add_subparsers(dest="command", required=True)
    r = sub.add_parser("render", help="image -> animation")
    r.add_argument("source")
    r.add_argument("-o", "--out", required=True)
    r.add_argument("--format", dest="fmt", choices=["html", "svg", "json"], default="html")
    r.add_argument("--style", choices=["dots", "math", "text"], default="dots")
    r.add_argument("--animation", default="auto", help="preset name or path to a .js file")
    r.add_argument("--charset", choices=["alpha", "numeric", "alnum"], default="alnum")
    r.add_argument("--text")
    r.add_argument("--effects", default="none", help="sway,wave,pulse,repel,attract")
    r.add_argument("--idle", action="store_true", help="keep the preset's gentle motion")
    r.add_argument("--duration", type=float)
    r.add_argument("--background", default="#0d0f14")
    r.add_argument("--seed", type=int, default=1)
    r.add_argument("--target", choices=["auto", "all"], default="auto")
    r.add_argument("--stride", type=int)
    r.add_argument("--palette", type=int, default=8)
    r.add_argument("--max-side", type=int, default=640)
    r.add_argument("--max-particles", type=int, default=9000)
    r.add_argument("--alpha-min", type=int, default=128)
    r.add_argument("--tolerance", type=float, default=32)
    r.add_argument("--epsilon", type=float, default=0.8)
    r.add_argument("--vivid", type=float, default=1.0, help="1.0 keeps true colour")
    sub.add_parser("list", help="show animation presets")
    n = sub.add_parser("new", help="write a starter custom animation")
    n.add_argument("name")
    c = sub.add_parser("check", help="test a custom animation (runs its code)")
    c.add_argument("file")
    return ap


def main(argv=None):
    a = vars(parser().parse_args(argv))
    command = a.pop("command")
    try:
        if command == "list":
            for name, about in ANIMATIONS.items():
                print(f"{name:14} {about}")
        elif command == "new":
            name = a["name"]
            if not re.fullmatch(r"[a-z][a-z0-9-]*", name):
                raise UserError("name: lowercase letters, digits and hyphens")
            path = Path(f"{name}.js")
            if path.exists():
                raise UserError(f"{path} already exists")
            path.write_text(STARTER % name, encoding="utf-8")
            print(path)
        elif command == "check":
            print(check(a["file"]))
        else:
            source, out = a.pop("source"), a.pop("out")
            a["effects"] = [] if a["effects"] == "none" else a["effects"].split(",")
            print(json.dumps(build(source, out, **a)))
    except (UserError, OSError, ImportError) as e:
        sys.exit(f"error: {e}")
