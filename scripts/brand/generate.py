"""Generate the Haqegna logo assets from the brand book (v1.0, Dec 2026, pages 9-10, 13, 16).

The symbol ("The Keeper") is drawn from its construction, not traced:
  outer radius 50, inner radius 32 (stroke 18), rim 10 units above the centre;
  goods 44 x 44, corner radius 3, top 20 units above the rim, lower corners 6 from the arc.
The wordmark is Sora Bold "Haqegna", tracked +5, converted to outlines (no font needed).

Run from the repo root:  python3 scripts/brand/generate.py
Needs: fonttools, uharfbuzz, cairosvg (pip install fonttools uharfbuzz cairosvg).
"""

from __future__ import annotations

import io
import json
import math
from pathlib import Path

import cairosvg
import uharfbuzz as hb
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
FONT = Path(__file__).with_name("fonts") / "Sora-Bold.ttf"
OUT = ROOT / "docs" / "brand"

# Brand book page 11.
INK = "#0E3B43"
ADEY = "#F5A623"
COTTON = "#F7F5F0"
TEAL = "#1F7A72"

# --- Symbol ------------------------------------------------------------------------------
R_OUT, R_IN, RIM = 50.0, 32.0, -10.0  # y grows downwards; the rim sits 10 above the centre
GOODS, GOODS_R, GOODS_TOP = 44.0, 3.0, -30.0


def _f(v: float) -> str:
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return "0" if s == "-0" else s


def cradle_path() -> str:
    xo = math.sqrt(R_OUT**2 - RIM**2)
    xi = math.sqrt(R_IN**2 - RIM**2)
    return (
        f"M{_f(-xo)} {_f(RIM)}A{_f(R_OUT)} {_f(R_OUT)} 0 1 0 {_f(xo)} {_f(RIM)}"
        f"H{_f(xi)}A{_f(R_IN)} {_f(R_IN)} 0 1 1 {_f(-xi)} {_f(RIM)}Z"
    )


def goods_rect() -> dict[str, float]:
    return {"x": -GOODS / 2, "y": GOODS_TOP, "size": GOODS, "r": GOODS_R}


# Symbol box: x -50..50, y -30..50 (100 x 80).
SYM_BOX = (-50.0, -30.0, 100.0, 80.0)

# --- Wordmark ----------------------------------------------------------------------------
CAP = 56.0  # symbol height 80 = about 1.42 x cap height, as in the book's lockups
TRACK = 5  # thousandths of an em


def wordmark(text: str = "Haqegna") -> tuple[str, tuple[float, float, float, float]]:
    """Outline of the wordmark with baseline at y=0, x from 0, in symbol units."""
    font = TTFont(FONT)
    upem = font["head"].unitsPerEm
    scale = CAP / font["OS/2"].sCapHeight
    blob = hb.Blob.from_file_path(str(FONT))
    hbfont = hb.Font(hb.Face(blob))
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(hbfont, buf, {"kern": True, "liga": False})
    glyphs = font.getGlyphSet()
    order = font.getGlyphOrder()
    pen = SVGPathPen(glyphs, ntos=lambda v: _f(v))
    x = 0.0
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions, strict=True):
        name = order[info.codepoint]
        t = TransformPen(pen, (scale, 0, 0, -scale, (x + pos.x_offset) * scale, 0))
        glyphs[name].draw(t)
        x += pos.x_advance + TRACK * upem / 1000
    d = pen.getCommands()
    # Bounds from the font's own boxes.
    from fontTools.pens.boundsPen import BoundsPen

    bp = BoundsPen(glyphs)
    x = 0.0
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions, strict=True):
        glyphs[order[info.codepoint]].draw(TransformPen(bp, (scale, 0, 0, -scale, x * scale, 0)))
        x += pos.x_advance + TRACK * upem / 1000
    x0, y0, x1, y1 = bp.bounds
    return d, (x0, y0, x1, y1)


# --- Lockups ----------------------------------------------------------------------------
WM_D, WM_BOUNDS = wordmark()
GAP = 0.65 * CAP
BASELINE = 10 + CAP / 2  # cap height centred on the symbol's centre line (y=10)
WM_X = 50 + GAP - WM_BOUNDS[0]


def symbol_svg(cradle: str, goods: str, *, x: float = 0, y: float = 0, k: float = 1) -> str:
    g = goods_rect()
    return (
        f'<g transform="translate({_f(x)} {_f(y)}) scale({_f(k)})">'
        f'<path id="cradle" d="{cradle_path()}" fill="{cradle}"/>'
        f'<rect id="goods" x="{_f(g["x"])}" y="{_f(g["y"])}" width="{_f(g["size"])}" '
        f'height="{_f(g["size"])}" rx="{_f(g["r"])}" fill="{goods}"/></g>'
    )


def horizontal_box() -> tuple[float, float, float, float]:
    top = min(-30.0, BASELINE + WM_BOUNDS[1])
    bottom = max(50.0, BASELINE + WM_BOUNDS[3])
    right = WM_X + WM_BOUNDS[2]
    return (-50.0, top, right + 50, bottom - top)


def svg_doc(box: tuple[float, float, float, float], body: str, pad: float = 0, bg: str | None = None) -> str:
    x, y, w, h = box
    x, y, w, h = x - pad, y - pad, w + 2 * pad, h + 2 * pad
    back = f'<rect x="{_f(x)}" y="{_f(y)}" width="{_f(w)}" height="{_f(h)}" fill="{bg}"/>' if bg else ""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{_f(x)} {_f(y)} {_f(w)} {_f(h)}">'
        f"{back}{body}</svg>\n"
    )


def horizontal_svg(cradle: str, goods: str, word: str, bg: str | None = None) -> str:
    body = symbol_svg(cradle, goods) + (
        f'<path id="wordmark" transform="translate({_f(WM_X)} {_f(BASELINE)})" d="{WM_D}" fill="{word}"/>'
    )
    return svg_doc(horizontal_box(), body, pad=8 if bg else 0, bg=bg)


def icon_svg(bg: str, cradle: str, goods: str, size: float = 100, fill: float = 0.60, rounded: float = 0) -> str:
    """Square icon: symbol width = fill x icon width, optically centred (book page 16)."""
    k = size * fill / 100
    cy = size / 2 - 10 * k  # centre of the 80-unit box on the icon centre
    rr = f' rx="{_f(rounded)}"' if rounded else ""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {_f(size)} {_f(size)}">'
        f'<rect width="{_f(size)}" height="{_f(size)}"{rr} fill="{bg}"/>'
        f"{symbol_svg(cradle, goods, x=size / 2, y=cy, k=k)}</svg>\n"
    )


def png(svg: str, px: int, path: Path, *, opaque: bool = False) -> None:
    data = cairosvg.svg2png(bytestring=svg.encode(), output_width=px, output_height=px)
    img = Image.open(io.BytesIO(data))
    if opaque:
        img = img.convert("RGB")
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path)


def write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


def main() -> None:
    # Master files.
    write(OUT / "haqegna-symbol.svg", svg_doc(SYM_BOX, symbol_svg(INK, ADEY)))
    write(OUT / "haqegna-symbol-reverse.svg", svg_doc(SYM_BOX, symbol_svg(COTTON, ADEY)))
    write(OUT / "haqegna-logo.svg", horizontal_svg(INK, ADEY, INK))
    write(OUT / "haqegna-logo-reverse.svg", horizontal_svg(COTTON, ADEY, COTTON))
    write(OUT / "haqegna-logo-on-ink.svg", horizontal_svg(COTTON, ADEY, COTTON, bg=INK))
    write(OUT / "haqegna-logo-black.svg", horizontal_svg("#000000", "#000000", "#000000"))
    write(OUT / "haqegna-logo-white-on-black.svg", horizontal_svg("#FFFFFF", "#FFFFFF", "#FFFFFF", bg="#000000"))
    customer_icon = icon_svg(INK, COTTON, ADEY)
    driver_icon = icon_svg(ADEY, INK, COTTON)
    write(OUT / "icon-customer.svg", customer_icon)
    write(OUT / "icon-driver.svg", driver_icon)

    # Shared geometry for the web and Flutter code.
    geo = {
        "cradle": cradle_path(),
        "goods": goods_rect(),
        "symbolBox": SYM_BOX,
        "wordmark": WM_D,
        "wordmarkX": round(WM_X, 2),
        "baseline": BASELINE,
        "horizontalBox": [round(v, 2) for v in horizontal_box()],
        "colors": {"ink": INK, "adey": ADEY, "cotton": COTTON, "teal": TEAL},
    }
    write(OUT / "logo-geometry.json", json.dumps(geo, indent=2) + "\n")
    ts = (
        "// Generated by scripts/brand/generate.py from the brand book. Do not edit.\n"
        f"export const LOGO = {json.dumps(geo, indent=2)} as const;\n"
    )
    write(ROOT / "apps/public_web/src/components/logo-geometry.ts", ts)
    write(ROOT / "apps/admin_web/src/components/portal/logo-geometry.ts", ts)
    write(ROOT / "packages/haqegna_ui/lib/src/logo_geometry.dart", dart_geometry(geo))

    # Favicons (customer icon, rounded) for both web apps.
    for app in ("public_web", "admin_web"):
        icon = icon_svg(INK, COTTON, ADEY, rounded=22)
        write(ROOT / f"apps/{app}/src/app/icon.svg", icon)
        buf = io.BytesIO(cairosvg.svg2png(bytestring=icon.encode(), output_width=256, output_height=256))
        Image.open(buf).save(
            ROOT / f"apps/{app}/src/app/favicon.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)]
        )
        png(icon_svg(INK, COTTON, ADEY), 180, ROOT / f"apps/{app}/src/app/apple-icon.png", opaque=True)

    # App icons and splash: customer = Ink icon, driver = Adey icon (page 16).
    for app, (bg, cradle, goods) in {
        "customer_app": (INK, COTTON, ADEY),
        "driver_app": (ADEY, INK, COTTON),
    }.items():
        base = ROOT / "apps" / app
        res = base / "android/app/src/main/res"
        for dens, px in {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}.items():
            # Legacy launcher: rounded square with a small inset, transparent corners.
            legacy = (
                f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'
                f'<rect x="4" y="4" width="92" height="92" rx="20" fill="{bg}"/>'
                f"{symbol_svg(cradle, goods, x=50, y=50 - 10 * 0.55, k=0.55)}</svg>"
            )
            png(legacy, px, res / f"mipmap-{dens}/ic_launcher.png")
            # Adaptive foreground: symbol at 50% of the 108 dp canvas, inside the 66% safe zone.
            fg_px = round(px * 108 / 48)
            fg = (
                f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">'
                f"{symbol_svg(cradle, goods, x=54, y=54 - 10 * 0.54, k=0.54)}</svg>"
            )
            png(fg, fg_px, res / f"mipmap-{dens}/ic_launcher_foreground.png")
        write(
            res / "mipmap-anydpi-v26/ic_launcher.xml",
            '<?xml version="1.0" encoding="utf-8"?>\n'
            '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
            '    <background android:drawable="@color/ic_launcher_background"/>\n'
            '    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n'
            "</adaptive-icon>\n",
        )
        write(
            res / "values/ic_launcher_background.xml",
            '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
            f'    <color name="ic_launcher_background">{bg}</color>\n'
            f'    <color name="splash_background">{INK}</color>\n'
            "</resources>\n",
        )
        # iOS: opaque full-bleed squares; iOS applies its own mask.
        ios = base / "ios/Runner/Assets.xcassets/AppIcon.appiconset"
        if ios.exists():
            contents = json.loads((ios / "Contents.json").read_text())
            square = icon_svg(bg, cradle, goods)
            for img in contents["images"]:
                if not img.get("filename"):
                    continue
                pt = float(img["size"].split("x")[0])
                scale = int(img["scale"].rstrip("x"))
                png(square, round(pt * scale), ios / img["filename"], opaque=True)


def dart_geometry(geo: dict) -> str:
    def chunks(s: str, n: int = 66) -> list[str]:
        out, cur = [], ""
        for tok in s.replace("Z", "Z ").split():
            if len(cur) + len(tok) + 1 > n:
                out.append(cur)
                cur = ""
            cur = f"{cur} {tok}".strip()
        if cur:
            out.append(cur)
        return out

    def lit(name: str, s: str) -> str:
        parts = chunks(s)
        body = "\n".join(f"    '{p} '" for p in parts[:-1]) + ("\n" if len(parts) > 1 else "")
        body += f"    '{parts[-1]}';"
        return f"const {name} =\n{body}\n"

    g = geo["goods"]
    box = geo["horizontalBox"]
    return (
        "// Generated by scripts/brand/generate.py from the brand book. Do not edit.\n\n"
        "/// SVG path of the cradle (symbol units; the symbol box is x -50..50, y -30..50).\n"
        + lit("cradlePath", geo["cradle"])
        + "\n/// The goods square: left, top, side, corner radius.\n"
        f"const goodsRect = <double>[{_f(g['x'])}, {_f(g['y'])}, {_f(g['size'])}, {_f(g['r'])}];\n"
        "\n/// Sora Bold \"Haqegna\" outlines, baseline at y = 0.\n"
        + lit("wordmarkPath", geo["wordmark"])
        + f"\n/// Where the wordmark sits in the horizontal lockup.\nconst wordmarkX = {float(geo['wordmarkX'])};\n"
        f"const wordmarkBaseline = {float(geo['baseline'])};\n"
        "\n/// Horizontal lockup box: left, top, width, height.\n"
        f"const horizontalBox = <double>[{', '.join(_f(v) for v in box)}];\n"
    )


# --- Splash (brand book p. 16: bilingual stacked logo on Ink) ------------------------------
# Sizes in dp; the Flutter start screen (haqegna_auth SplashScreen) uses the same numbers.
UI_FONTS = ROOT / "packages/haqegna_ui/fonts"
SPLASH_SYMBOL_W = 96.0  # symbol width
SPLASH_WORD_W = 1.95 * SPLASH_SYMBOL_W  # wordmark width
SPLASH_GAP_1 = 22.0  # symbol bottom -> wordmark cap top
SPLASH_GAP_2 = 18.0  # wordmark descender -> Amharic name
SPLASH_AM_SIZE = 22.0  # Amharic name, font size
TAGLINE = "Trust in every delivery"
TAGLINE_SIZE = 13.0


def text_path(text: str, font_path: Path, size: float) -> tuple[str, tuple[float, float, float, float], float]:
    """Outline of a line of text at a font size (px), baseline y=0; returns d, bounds, advance."""
    from fontTools.pens.boundsPen import BoundsPen

    font = TTFont(font_path)
    scale = size / font["head"].unitsPerEm
    hbfont = hb.Font(hb.Face(hb.Blob.from_file_path(str(font_path))))
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(hbfont, buf)
    glyphs = font.getGlyphSet()
    order = font.getGlyphOrder()
    pen = SVGPathPen(glyphs, ntos=lambda v: _f(v))
    bp = BoundsPen(glyphs)
    x = 0.0
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions, strict=True):
        tr = (scale, 0, 0, -scale, (x + pos.x_offset) * scale, 0)
        glyphs[order[info.codepoint]].draw(TransformPen(pen, tr))
        glyphs[order[info.codepoint]].draw(TransformPen(bp, tr))
        x += pos.x_advance
    return pen.getCommands(), bp.bounds, x * scale


def splash_svg(*, scale: float = 1.0) -> tuple[str, float, float]:
    """Stacked bilingual reverse logo (transparent), in dp x scale."""
    k_sym = SPLASH_SYMBOL_W / 100
    wm_w = WM_BOUNDS[2] - WM_BOUNDS[0]
    k_wm = SPLASH_WORD_W / wm_w
    cap = CAP * k_wm
    w = max(SPLASH_WORD_W, SPLASH_SYMBOL_W) + 8
    cx = w / 2
    sym_h = 80 * k_sym
    base = sym_h + SPLASH_GAP_1 + cap
    desc = WM_BOUNDS[3] * k_wm
    am_d, am_b, _ = text_path("ሀቀኛ", UI_FONTS / "NotoSansEthiopic-Bold.ttf", SPLASH_AM_SIZE)
    am_top = base + desc + SPLASH_GAP_2
    am_base = am_top - am_b[1]
    am_x = cx - (am_b[0] + am_b[2]) / 2
    h = am_base + am_b[3] + 4
    body = (
        symbol_svg(COTTON, ADEY, x=cx, y=30 * k_sym, k=k_sym)
        + f'<path transform="translate({_f(cx - SPLASH_WORD_W / 2 - WM_BOUNDS[0] * k_wm)} {_f(base)}) '
        f'scale({_f(k_wm)})" d="{WM_D}" fill="{COTTON}"/>'
        + f'<path transform="translate({_f(am_x)} {_f(am_base)})" d="{am_d}" fill="{ADEY}"/>'
    )
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{_f(w * scale)}" height="{_f(h * scale)}" '
        f'viewBox="0 0 {_f(w)} {_f(h)}">{body}</svg>'
    )
    return svg, w, h


def tagline_svg(*, scale: float = 1.0) -> str:
    d, b, adv = text_path(TAGLINE, UI_FONTS / "NotoSans-Regular.ttf", TAGLINE_SIZE)
    w, h = adv + 4, TAGLINE_SIZE * 1.6
    base = TAGLINE_SIZE * 1.15
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{_f(w * scale)}" height="{_f(h * scale)}" '
        f'viewBox="0 0 {_f(w)} {_f(h)}"><path transform="translate(2 {_f(base)})" d="{d}" '
        f'fill="{COTTON}" fill-opacity="0.75"/></svg>'
    )


def splash_assets() -> None:
    write(OUT / "splash-logo.svg", splash_svg()[0] + "\n")
    densities = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}
    for app in ("customer_app", "driver_app"):
        base = ROOT / "apps" / app
        res = base / "android/app/src/main/res"
        for dens, sc in densities.items():
            d = res / f"drawable-{dens}"
            d.mkdir(parents=True, exist_ok=True)
            Image.open(io.BytesIO(cairosvg.svg2png(bytestring=splash_svg(scale=sc)[0].encode()))).save(
                d / "splash_logo.png"
            )
            Image.open(io.BytesIO(cairosvg.svg2png(bytestring=tagline_svg(scale=sc).encode()))).save(
                d / "splash_tagline.png"
            )
            # Android 12+ system splash: symbol inside the 288 dp icon canvas (inner 192 dp circle).
            k = 120 / 100
            icon = (
                f'<svg xmlns="http://www.w3.org/2000/svg" width="{_f(288 * sc)}" height="{_f(288 * sc)}" '
                f'viewBox="0 0 288 288">{symbol_svg(COTTON, ADEY, x=144, y=144 - 10 * k, k=k)}</svg>'
            )
            Image.open(io.BytesIO(cairosvg.svg2png(bytestring=icon.encode()))).save(d / "splash_icon.png")
            old = d / "splash_symbol.png"
            if old.exists():
                old.unlink()
        layer = (
            '<?xml version="1.0" encoding="utf-8"?>\n'
            "<!-- Splash (brand book p. 16): bilingual stacked logo on Ink, brand line at the bottom.\n"
            "     Generated by scripts/brand/generate.py. -->\n"
            '<layer-list xmlns:android="http://schemas.android.com/apk/res/android">\n'
            '    <item android:drawable="@color/splash_background" />\n'
            "    <item>\n"
            '        <bitmap android:gravity="center" android:src="@drawable/splash_logo" />\n'
            "    </item>\n"
            '    <item android:bottom="48dp">\n'
            '        <bitmap android:gravity="bottom|center_horizontal" android:src="@drawable/splash_tagline" />\n'
            "    </item>\n"
            "</layer-list>\n"
        )
        write(res / "drawable/launch_background.xml", layer)
        write(res / "drawable-v21/launch_background.xml", layer)
        colors = (res / "values/ic_launcher_background.xml").read_text()
        import re as _re

        colors = _re.sub(r'(<color name="splash_background">)[^<]*', rf"\g<1>{INK}", colors)
        write(res / "values/ic_launcher_background.xml", colors)
        v31 = (
            '<?xml version="1.0" encoding="utf-8"?>\n'
            "<!-- Android 12+ draws its own splash: the symbol on Ink, the brand line below.\n"
            "     Generated by scripts/brand/generate.py. -->\n"
            "<resources>\n"
            '    <style name="LaunchTheme" parent="@android:style/Theme.Black.NoTitleBar">\n'
            '        <item name="android:windowBackground">@drawable/launch_background</item>\n'
            '        <item name="android:windowSplashScreenBackground">@color/splash_background</item>\n'
            '        <item name="android:windowSplashScreenAnimatedIcon">@drawable/splash_icon</item>\n'
            '        <item name="android:windowSplashScreenBrandingImage">@drawable/splash_tagline</item>\n'
            "    </style>\n"
            "</resources>\n"
        )
        write(res / "values-v31/styles.xml", v31)
        write(res / "values-night-v31/styles.xml", v31)

        launch = base / "ios/Runner/Assets.xcassets/LaunchImage.imageset"
        tag = base / "ios/Runner/Assets.xcassets/LaunchTagline.imageset"
        tag.mkdir(parents=True, exist_ok=True)
        for folder, make in ((launch, lambda sc: splash_svg(scale=sc)[0]), (tag, lambda sc: tagline_svg(scale=sc))):
            names = {1: "{}.png", 2: "{}@2x.png", 3: "{}@3x.png"}
            stem = folder.name.split(".")[0]
            images = []
            for sc, pat in names.items():
                fn = pat.format(stem)
                Image.open(io.BytesIO(cairosvg.svg2png(bytestring=make(sc).encode()))).save(folder / fn)
                images.append({"idiom": "universal", "filename": fn, "scale": f"{sc}x"})
            write(folder / "Contents.json", json.dumps({"images": images, "info": {"version": 1, "author": "xcode"}}, indent=2) + "\n")
        _, lw, lh = splash_svg()
        tw = float(_re.search(r'width="([\d.]+)"', tagline_svg()).group(1))
        th = float(_re.search(r'height="([\d.]+)"', tagline_svg()).group(1))
        write(base / "ios/Runner/Base.lproj/LaunchScreen.storyboard", storyboard(lw, lh, tw, th))


def storyboard(lw: float, lh: float, tw: float, th: float) -> str:
    r, g, b = (int(INK[i : i + 2], 16) / 255 for i in (1, 3, 5))
    return f"""<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<document type="com.apple.InterfaceBuilder3.CocoaTouch.Storyboard.XIB" version="3.0" toolsVersion="12121" systemVersion="16G29" targetRuntime="iOS.CocoaTouch" propertyAccessControl="none" useAutolayout="YES" launchScreen="YES" colorMatched="YES" initialViewController="01J-lp-oVM">
    <dependencies>
        <deployment identifier="iOS"/>
        <plugIn identifier="com.apple.InterfaceBuilder.IBCocoaTouchPlugin" version="12089"/>
    </dependencies>
    <scenes>
        <!--View Controller-->
        <scene sceneID="EHf-IW-A2E">
            <objects>
                <viewController id="01J-lp-oVM" sceneMemberID="viewController">
                    <layoutGuides>
                        <viewControllerLayoutGuide type="top" id="Ydg-fD-yQy"/>
                        <viewControllerLayoutGuide type="bottom" id="xbc-2k-c8Z"/>
                    </layoutGuides>
                    <view key="view" contentMode="scaleToFill" id="Ze5-6b-2t3">
                        <autoresizingMask key="autoresizingMask" widthSizable="YES" heightSizable="YES"/>
                        <subviews>
                            <imageView opaque="NO" clipsSubviews="YES" multipleTouchEnabled="YES" contentMode="center" image="LaunchImage" translatesAutoresizingMaskIntoConstraints="NO" id="YRO-k0-Ey4">
                            </imageView>
                            <imageView opaque="NO" clipsSubviews="YES" multipleTouchEnabled="YES" contentMode="center" image="LaunchTagline" translatesAutoresizingMaskIntoConstraints="NO" id="Tg1-aB-c9D">
                            </imageView>
                        </subviews>
                        <color key="backgroundColor" red="{r:.4f}" green="{g:.4f}" blue="{b:.4f}" alpha="1" colorSpace="custom" customColorSpace="sRGB"/>
                        <constraints>
                            <constraint firstItem="YRO-k0-Ey4" firstAttribute="centerX" secondItem="Ze5-6b-2t3" secondAttribute="centerX" id="1a2-6s-vTC"/>
                            <constraint firstItem="YRO-k0-Ey4" firstAttribute="centerY" secondItem="Ze5-6b-2t3" secondAttribute="centerY" id="4X2-HB-R7a"/>
                            <constraint firstItem="Tg1-aB-c9D" firstAttribute="centerX" secondItem="Ze5-6b-2t3" secondAttribute="centerX" id="Tg2-aB-c9D"/>
                            <constraint firstItem="xbc-2k-c8Z" firstAttribute="top" secondItem="Tg1-aB-c9D" secondAttribute="bottom" constant="48" id="Tg3-aB-c9D"/>
                        </constraints>
                    </view>
                </viewController>
                <placeholder placeholderIdentifier="IBFirstResponder" id="iYj-Kq-Ea1" userLabel="First Responder" sceneMemberID="firstResponder"/>
            </objects>
            <point key="canvasLocation" x="53" y="375"/>
        </scene>
    </scenes>
    <resources>
        <image name="LaunchImage" width="{_f(lw)}" height="{_f(lh)}"/>
        <image name="LaunchTagline" width="{_f(tw)}" height="{_f(th)}"/>
    </resources>
</document>
"""


if __name__ == "__main__":
    main()
    splash_assets()
