#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Perdiem 아이콘·공유 카드(og.png 1200×630)를 만든다. 화면과 같은 팔레트, Pillow 만 사용.

실행: python3 scripts/make_og.py
"""
from __future__ import annotations

import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"

FONT_SANS = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothic.ttf"]
FONT_SANS_B = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf"]
FONT_SERIF_B = ["/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumMyeongjoBold.ttf"]
FONT_MONO = ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"]

PAPER = (242, 239, 233)
CARD = (251, 252, 254)
INK = (17, 24, 32)
INK2 = (27, 37, 48)
MUT = (70, 82, 94)
FAINT = (86, 99, 112)
RULE = (203, 213, 222)
TEAL = (36, 66, 74)
RUST = (138, 59, 42)
AMBER = (122, 90, 18)
CREAM = (221, 232, 234)


def _font(paths, size):
    for p in paths:
        if pathlib.Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except OSError:
                continue
    return ImageFont.load_default()


def sans(size):
    return _font(FONT_SANS, size)


def sans_b(size):
    return _font(FONT_SANS_B, size)


def serif_b(size):
    return _font(FONT_SERIF_B, size)


def mono(size):
    return _font(FONT_MONO, size)


SVG = (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Perdiem">\n'
    '<rect width="64" height="64" rx="13" fill="#24424a"/>\n'
    '<rect x="17" y="14" width="30" height="36" rx="4" fill="none" stroke="#dde8ea" stroke-width="3"/>\n'
    '<path d="M24 23h16M24 30h10" stroke="#dde8ea" stroke-width="2.8" stroke-linecap="round"/>\n'
    '<circle cx="40" cy="42" r="10" fill="#8a3b2a"/>\n'
    '<path d="M36 42h8M40 38v8" stroke="#f2efe9" stroke-width="2.6" stroke-linecap="round"/>\n'
    '</svg>\n'
)


def receipt(d, cx, cy, s, ink, accent):
    """정산서 한 장과 동전 — 화면의 대장 표식."""
    w, h = 15 * s, 18 * s
    d.rounded_rectangle([cx - w, cy - h * 1.18, cx + w * 0.55, cy + h * 0.9], radius=max(2, int(3 * s)), fill=ink)
    d.line([cx - w + 5 * s, cy - h * 0.72, cx + w * 0.55 - 6 * s, cy - h * 0.72], fill=(242, 239, 233), width=max(1, int(2.2 * s)))
    d.line([cx - w + 5 * s, cy - h * 0.38, cx - w + 5 * s + 8 * s, cy - h * 0.38], fill=(242, 239, 233), width=max(1, int(2.2 * s)))
    d.ellipse([cx + w * 0.02, cy + h * 0.18, cx + w * 0.02 + 15 * s, cy + h * 0.18 + 15 * s], fill=accent)
    d.line([cx + w * 0.02 + 4.5 * s, cy + h * 0.18 + 7.5 * s, cx + w * 0.02 + 10.5 * s, cy + h * 0.18 + 7.5 * s], fill=(242, 239, 233), width=max(1, int(2.2 * s)))


def icons() -> None:
    (ASSETS / "favicon.svg").write_text(SVG, encoding="utf-8")
    for size, name in [(32, "favicon-32.png"), (180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png")]:
        img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        s = size / 64
        d.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 13 / 64), fill=TEAL)
        receipt(d, 30 * s, 32 * s, s * 1.05, (242, 239, 233), (203, 96, 74))
        img.save(ASSETS / name)


def og_card() -> None:
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    for x in range(0, W, 40):
        d.line([x, 0, x, H], fill=(235, 231, 223), width=1)
    for y in range(0, H, 40):
        d.line([0, y, W, y], fill=(235, 231, 223), width=1)
    d.rectangle([0, 0, W, 10], fill=TEAL)

    d.rounded_rectangle([64, 54, 118, 108], radius=12, fill=TEAL)
    receipt(d, 88, 82, 1.4, CREAM, (203, 96, 74))
    d.text((136, 50), "Perdiem", font=serif_b(38), fill=INK)
    d.text((138, 106), "출장 여비 정산 · expenses", font=sans(17), fill=MUT)

    d.text((64, 172), "이 여비,", font=serif_b(52), fill=INK)
    d.text((64, 238), "맞는가", font=serif_b(50), fill=INK)
    d.text((64, 320), "근거·기간·운임·숙박·일비·겹침·기한·증빙.", font=sans(20), fill=INK2)
    d.text((64, 354), "여덟 신호로 출장 여비를 판정합니다.", font=sans(20), fill=INK2)

    d.rounded_rectangle([742, 122, 1146, 520], radius=18, fill=CARD, outline=RULE, width=2)
    d.text((770, 146), "표본 · 한빛기록관 2026년 여비 대장", font=sans_b(16), fill=INK)
    d.rounded_rectangle([770, 182, 846, 260], radius=12, fill=(245, 236, 220), outline=AMBER, width=2)
    d.text((798, 200), "B", font=serif_b(40), fill=AMBER)
    d.text((866, 190), "81.0", font=serif_b(50), fill=TEAL)
    d.text((1006, 218), "/ 100", font=mono(21), fill=FAINT)

    d.text((770, 288), "청구 금액", font=sans_b(13), fill=MUT)
    total = 344
    segs = [(int(total * 0.902), TEAL), (int(total * 0.082), RUST), (int(total * 0.015), AMBER)]
    x = 770
    for w, c in segs:
        d.rectangle([x, 310, x + w - 2, 324], fill=c)
        x += w
    for i, (lab, c) in enumerate([("기준 안", TEAL), ("초과", RUST), ("미달", AMBER)]):
        xx = 770 + i * 96
        d.rectangle([xx, 338, xx + 10, 348], fill=c)
        d.text((xx + 16, 336), lab, font=sans(13), fill=MUT)

    d.text((770, 380), "청구 1,646,000 · 기준 1,480,000", font=sans_b(16), fill=RUST)
    d.text((770, 406), "초과 135,000 · 기한 초과 2 · 증빙 1", font=sans(14), fill=MUT)
    d.text((770, 432), "출장 12건 · 지적 15건", font=sans(15), fill=MUT)
    d.text((770, 470), "전송 0 · 서버 0 · KO/EN", font=sans(14), fill=FAINT)

    d.text((64, 540), "changgi.github.io/perdiem · MIT · no server", font=mono(19), fill=MUT)
    img.save(ROOT / "og.png")


if __name__ == "__main__":
    icons()
    og_card()
