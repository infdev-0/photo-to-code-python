"""Regenerate every picture in docs/images from examples/rose.png (or any image).

Needs: pip install playwright && playwright install chromium
Usage: python scripts/make_media.py [image]
"""
import io
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "src"))
from photocode.build import ANIMATIONS, build  # noqa: E402
from photocode.core import load  # noqa: E402

OUT = ROOT / "docs" / "images"
BG, VIVID = "#0d0f14", 1.6
SOURCE = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "examples" / "rose.png"


def font(size, bold=True):
    name = "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"
    try:
        return ImageFont.truetype(name, size)
    except OSError:
        return ImageFont.load_default(size)


def shot(page):
    return Image.open(io.BytesIO(page.screenshot())).convert("RGB")


def open_page(browser, tmp, size, **options):
    path = Path(tmp) / "a.html"
    info = build(SOURCE, path, vivid=VIVID, **options)
    page = browser.new_page(viewport={"width": size[0], "height": size[1]})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(path.as_uri())
    page.evaluate("__ptc.pause()")
    page.wait_for_timeout(100)
    # headless browsers report a cursor at 0,0; remove it before drawing frames
    page.evaluate("canvas => document.getElementById('c').dispatchEvent(new PointerEvent('pointerleave'))")
    return page, info, errors


def seek(page, seconds, start=0.0, fps=30):
    """Step through time so animations with memory stay correct."""
    page.evaluate("([a,b,f]) => { for (let s = a; s <= b; s += 1 / f) __ptc.seek(s); __ptc.seek(b); }",
                  [start, seconds, fps])


def final(browser, tmp, size, **options):
    page, info, errors = open_page(browser, tmp, size, **options)
    seek(page, page.evaluate("__ptc.env.duration") + 2)
    image = shot(page)
    page.close()
    assert not errors, errors
    return image, info


def gif(browser, tmp, name, frames=30, size=(300, 340), **options):
    page, _, errors = open_page(browser, tmp, size, **options)
    duration = page.evaluate("__ptc.env.duration")
    images, last = [], 0.0
    for i in range(frames):
        now = duration * 1.05 * i / (frames - 1)
        seek(page, now, last)
        last = now
        images.append(shot(page).quantize(64, dither=Image.Dither.NONE))
    page.close()
    assert not errors, errors
    images[0].save(OUT / f"{name}.gif", save_all=True, append_images=images[1:],
                   duration=[int(duration * 1000 / frames)] * (frames - 1) + [1800],
                   loop=0, optimize=True)


def caption(canvas, text, centre, size=22, colour="#e8e8ee"):
    ImageDraw.Draw(canvas).text(centre, text, font=font(size), fill=colour, anchor="mm")


def real_panel(size):
    art = Image.fromarray(load(SOURCE, int(size[1] * 0.9), VIVID))
    panel = Image.new("RGB", size, BG)
    panel.paste(art, ((size[0] - art.width) // 2, (size[1] - art.height) // 2), art)
    return panel


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    art = Image.fromarray(load(SOURCE, 720, VIVID))
    art.save(OUT / "rose-vivid.png", optimize=True)
    with sync_playwright() as p, tempfile.TemporaryDirectory() as tmp:
        browser = p.chromium.launch()
        size = (520, 600)
        math, info = final(browser, tmp, size, style="math", max_side=760, stride=6)
        print("math rose:", info["count"], "particles")

        # logo: square crop of the flower head, built from maths
        square, _ = final(browser, tmp, (720, 720), style="math", max_side=760, stride=6)
        square.save(OUT / "logo.png", optimize=True)

        hero = Image.new("RGB", (1200, 760), BG)
        caption(hero, "photo-to-code", (600, 46), 40)
        caption(hero, "Real picture  →  rebuilt from maths symbols. No image or video credits.",
                (600, 92), 19, "#9aa0ad")
        hero.paste(real_panel(size), (50, 115))
        hero.paste(math, (630, 115))
        caption(hero, "→", (600, 410), 46, "#ff4d4d")
        caption(hero, "real picture", (310, 735), 20, "#4fd46a")
        caption(hero, "math version", (890, 735), 20, "#ff5a4f")
        hero.save(OUT / "hero.png", optimize=True)

        styles = Image.new("RGB", (1600, 520), BG)
        panels = [("real", real_panel((400, 470)))]
        for label, options in [("dots", {"style": "dots"}), ("math", {"style": "math"}),
                               ("alphanumeric", {"style": "text"})]:
            panels.append((label, final(browser, tmp, (400, 470), **options)[0]))
        for i, (label, image) in enumerate(panels):
            styles.paste(image, (i * 400, 0))
            caption(styles, label, (i * 400 + 200, 495))
        styles.save(OUT / "styles.png", optimize=True)

        sheet = Image.new("RGB", (1500, 1080), BG)
        for i, name in enumerate(ANIMATIONS):
            image, _ = final(browser, tmp, (300, 320), animation=name)
            x, y = i % 5 * 300, i // 5 * 360
            sheet.paste(image, (x, y))
            caption(sheet, name, (x + 150, y + 340), 18)
        sheet.save(OUT / "all-final-frames.png", optimize=True)

        for name in ANIMATIONS:
            style = {"lissajous": "math", "rain": "text"}.get(name, "dots")
            gif(browser, tmp, name, animation=name, style=style)
        browser.close()


if __name__ == "__main__":
    main()
