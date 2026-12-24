#!/usr/bin/env python3
"""v6 3단 스위치 비교 합성 이미지 (00-home-compare-3modes.png).

01-home-original-desktop.png / 02-home-redpen-desktop.png / 03-home-draft-desktop.png 를
나란히 놓고 ① 원본 응답 · ② 빨간펜 첨삭 · ③ 고친 후 초안 캡션을 단다.
실행: python3 scripts/compose-v6.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "screenshots-v6"
FONT = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf"
FONT_BOLD = "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.ttf"

PAPER = (247, 244, 238)
INK = (23, 22, 20)
RED = (184, 50, 39)
RULE = (211, 205, 194)

items = [
    ("01-home-original-desktop.png", "① 원본 응답", "AI 6곳의 실제 응답 원문 · 부른 브랜드 · 인용 출처"),
    ("02-home-redpen-desktop.png", "② 빨간펜 첨삭", "동그라미 · 취소선 · 화살표 + 여백 메모"),
    ("03-home-draft-desktop.png", "③ 고친 후 초안", "홈페이지 FAQ 문장 · 문장 복사 · 교정수첩 저장"),
]

PAD = 28
GAP = 18
TITLE_H = 78
CAP_H = 62
scale = 0.5

imgs = [Image.open(OUT / name).convert("RGB") for name, _, _ in items]
w = int(imgs[0].width * scale)
h = int(imgs[0].height * scale)
canvas_w = PAD * 2 + w * 3 + GAP * 2
canvas_h = PAD + TITLE_H + CAP_H + h + PAD

canvas = Image.new("RGB", (canvas_w, canvas_h), PAPER)
draw = ImageDraw.Draw(canvas)
f_title = ImageFont.truetype(FONT_BOLD, 32)
f_sub = ImageFont.truetype(FONT, 18)
f_cap = ImageFont.truetype(FONT, 24)
f_cap_sub = ImageFont.truetype(FONT, 15)

draw.text((PAD, PAD + 2), "AI 취재노트 v6 — AI 답변 빨간펜 첨삭기", font=f_title, fill=INK)
draw.text((PAD, PAD + 42), "첫 화면 교정지 한 장: ① 원본 응답 → ② 빨간펜 첨삭 → ③ 고친 후 초안 (실제 GenRank.com 2026-52주 스냅샷 · 유디치과)", font=f_sub, fill=(75, 72, 66))
draw.line((PAD, PAD + TITLE_H - 8, canvas_w - PAD, PAD + TITLE_H - 8), fill=RULE, width=2)

for i, (name, cap, sub) in enumerate(items):
    x = PAD + i * (w + GAP)
    y0 = PAD + TITLE_H
    color = RED if i == 1 else INK
    draw.text((x, y0 + 4), cap, font=f_cap, fill=color)
    draw.text((x + 2, y0 + 36), sub, font=f_cap_sub, fill=(109, 104, 95))
    im = imgs[i].resize((w, h), Image.LANCZOS)
    canvas.paste(im, (x, y0 + CAP_H))
    draw.rectangle((x - 1, y0 + CAP_H - 1, x + w, y0 + CAP_H + h), outline=INK, width=1)

out_path = OUT / "00-home-compare-3modes.png"
canvas.save(out_path, optimize=True)
print(f"saved {out_path} {canvas.width}x{canvas.height}")
