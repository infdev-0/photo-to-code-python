import json
import shutil

import numpy as np
import pytest
from PIL import Image

from photocode.build import ANIMATIONS, WEB, UserError, build
from photocode.cli import STARTER, check

node = pytest.mark.skipif(not shutil.which("node"), reason="needs Node.js")


@pytest.fixture
def square(tmp_path):
    rgba = np.zeros((64, 64, 4), np.uint8)
    rgba[8:56, 8:56] = (200, 40, 40, 255)
    path = tmp_path / "square.png"
    Image.fromarray(rgba).save(path)
    return path


@pytest.mark.parametrize("style", ["dots", "math", "text"])
def test_styles(square, tmp_path, style):
    out = tmp_path / "a.html"
    info = build(square, out, style=style, max_side=64)
    assert info["count"] > 0
    assert "__DATA__" not in out.read_text(encoding="utf-8")


@pytest.mark.parametrize("charset,test", [("alpha", str.isalpha), ("numeric", str.isdigit)])
def test_charsets(square, tmp_path, charset, test):
    out = tmp_path / "a.json"
    build(square, out, fmt="json", style="text", charset=charset, max_side=64)
    assert all(test(p[5]) for p in json.loads(out.read_text())["points"])


def test_same_input_same_output(square, tmp_path):
    for name in ("a", "b"):
        build(square, tmp_path / name, style="math", max_side=64)
    assert (tmp_path / "a").read_bytes() == (tmp_path / "b").read_bytes()


def test_white_background_removed(tmp_path):
    img = Image.new("RGB", (64, 64), "white")
    img.paste((0, 120, 0), (16, 16, 48, 48))
    img.save(tmp_path / "w.png")
    info = build(tmp_path / "w.png", tmp_path / "w.json", fmt="json", max_side=64)
    assert info["coverage"] == 0.25


def test_text_cannot_break_out_of_script(square, tmp_path):
    out = tmp_path / "a.html"
    build(square, out, style="text", text="</script><b>", max_side=64)
    assert "</script><b>" not in out.read_text(encoding="utf-8")


@pytest.mark.parametrize("bad", [{"duration": 0}, {"effects": ["spin"]}, {"background": "red"},
                                 {"animation": "nope"}, {"max_particles": 0}])
def test_bad_options(square, tmp_path, bad):
    with pytest.raises(UserError):
        build(square, tmp_path / "a.html", max_side=64, **bad)


def test_svg(square, tmp_path):
    pytest.importorskip("cv2")
    build(square, tmp_path / "a.svg", fmt="svg", max_side=64)
    assert (tmp_path / "a.svg").read_text().startswith("<svg")


@node
@pytest.mark.parametrize("name", ANIMATIONS)
def test_every_animation_ends_on_the_reconstruction(name):
    if name == "contour":
        pytest.importorskip("cv2")
    assert check(WEB / "animations" / f"{name}.js").startswith("ok")


@node
def test_starter_template_passes(tmp_path):
    path = tmp_path / "mine.js"
    path.write_text(STARTER % "mine")
    assert check(path).startswith("ok")


@node
def test_check_rejects_an_animation_that_never_arrives(tmp_path):
    path = tmp_path / "bad.js"
    path.write_text("PTC.animation('bad', {frame(p) { p.x += 5; }});")
    with pytest.raises(UserError, match="home"):
        check(path)
