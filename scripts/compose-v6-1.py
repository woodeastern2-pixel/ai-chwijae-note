#!/usr/bin/env python3
"""v6 vs v6.1 나란히 비교 이미지 (00-before-after-redpen-desktop.png).

왼쪽: docs/screenshots-v6/02-home-redpen-desktop.png (v6)
오른쪽: docs/screenshots-v6-1/01-home-redpen-desktop.png (v6.1)
실행: python3 scripts/compose-v6-1.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
BEFORE = ROOT / "docs" / "screenshots-v6" / "02-home-redpen-desktop.png"
AFTER = ROOT / "docs" / "screenshots-v6-1" / "01-home-redpen-desktop.png"
OUT = ROOT / "docs" / "screenshots-v6-1" / "00-before-after-redpen-desktop.png"

FONT = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf"
FONT_BOLD = "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.ttf"

PAPER = (247, 244, 238)
INK = (23, 22, 20)
RED = (184, 50, 39)
MUTED = (109, 104, 95)
RULE = (211, 205, 194)

PAD = 28
GAP = 24
TITLE_H = 86
CAP_H = 74
scale = 0.66

before = Image.open(BEFORE).convert("RGB")
after = Image.open(AFTER).convert("RGB")
w = int(before.width * scale)
h = int(before.height * scale)
after = after.resize((w, h), Image.LANCZOS)
before = before.resize((w, h), Image.LANCZOS)

canvas_w = PAD * 2 + w * 2 + GAP
canvas_h = PAD + TITLE_H + CAP_H + h + PAD
canvas = Image.new("RGB", (canvas_w, canvas_h), PAPER)
draw = ImageDraw.Draw(canvas)

f_title = ImageFont.truetype(FONT_BOLD, 30)
f_sub = ImageFont.truetype(FONT, 16)
f_cap = ImageFont.truetype(FONT, 23)
f_cap_sub = ImageFont.truetype(FONT, 14)

draw.text((PAD, PAD), "AI 취재노트 — v6 → v6.1 빨간펜 단일 시선 미니멀 리디자인", font=f_title, fill=INK)
draw.text(
    (PAD, PAD + 44),
    "대표님 피드백: “시선이 이것저것 너무 많아서 분산되잖아? 진짜 필요한 것만 딱 뽑아서 볼 수 있도록 다시 디자인 해봐.” · 같은 데이터(GenRank.com 2026-52주 · 유디치과 · 합리적인 가격의 네트워크 치과 브랜드는?)",
    font=f_sub,
    fill=MUTED,
)
draw.line((PAD, PAD + TITLE_H - 8, canvas_w - PAD, PAD + TITLE_H - 8), fill=RULE, width=2)

items = [
    (before, PAD, "v6 (before) — 7층이 쌓인 첫 화면", "헤더 2줄 · 마스트헤드 · 질문 칩 2줄 · 콜아웃 3박스 · 원문은 그 아래에서야 등장", MUTED),
    (after, PAD + w + GAP, "v6.1 (after) — 시선 3덩어리", "얇은 헤더 1줄 · 브랜드·질문 한 줄 바 · 중앙 교정지 한 장(질문 → 스위치 → 한 줄 요약 → 빨간펜 원문)", RED),
]

for im, x, cap, sub, color in items:
    y0 = PAD + TITLE_H
    draw.text((x, y0 + 4), cap, font=f_cap, fill=color)
    draw.text((x + 1, y0 + 38), sub, font=f_cap_sub, fill=MUTED)
    canvas.paste(im, (x, y0 + CAP_H))
    draw.rectangle((x - 1, y0 + CAP_H - 1, x + w, y0 + CAP_H + h), outline=INK, width=1)

canvas.save(OUT, optimize=True)
print(f"saved {OUT} {canvas.width}x{canvas.height}")
