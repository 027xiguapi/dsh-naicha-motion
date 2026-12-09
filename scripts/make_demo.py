#!/usr/bin/env python3
"""Draw the demo stills for the naicha-motion bundle.

These are vector line-art placeholders so the renderer can be exercised without
spending ImageGen credits. In production the stills come from ImageGen; the
renderer only requires a transparent RGBA still with a light background.
"""

from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
DEMO = HERE.parent / "demo"
ASSETS = DEMO / "assets"
SCALE = 3
W, H = 1600, 900

INK = (38, 32, 26, 255)
INK_SOFT = (96, 72, 52, 255)
CREAM = (250, 244, 230, 255)
TEA = (176, 128, 74, 255)
TEA_DARK = (120, 82, 44, 255)
PEARL = (58, 42, 34, 255)
MINT = (92, 148, 118, 255)


def canvas():
    im = Image.new("RGBA", (W * SCALE, H * SCALE), (0, 0, 0, 0))
    return im, ImageDraw.Draw(im)


def scaled(*values):
    return [int(v * SCALE) for v in values]


def line(d, points, width=10, fill=INK):
    d.line([(int(x * SCALE), int(y * SCALE)) for x, y in points], fill=fill, width=int(width * SCALE), joint="curve")


def ellipse(d, box, fill=None, outline=INK, width=10):
    d.ellipse(scaled(*box), fill=fill, outline=outline, width=int(width * SCALE))


def rounded(d, box, radius=40, fill=None, outline=INK, width=10):
    d.rounded_rectangle(scaled(*box), radius=int(radius * SCALE), fill=fill, outline=outline, width=int(width * SCALE))


def scene_one():
    """A tea leaf sprig above a small tasting cup."""
    im, d = canvas()
    # cup body
    d.polygon(
        [(480 * SCALE, 560 * SCALE), (1120 * SCALE, 560 * SCALE), (1040 * SCALE, 820 * SCALE), (560 * SCALE, 820 * SCALE)],
        fill=CREAM, outline=INK, width=10 * SCALE,
    )
    ellipse(d, (470, 520, 1130, 610), fill=CREAM, outline=INK, width=10)
    ellipse(d, (540, 552, 1060, 606), fill=TEA, outline=None, width=0)
    # saucer
    ellipse(d, (420, 800, 1180, 870), fill=None, outline=INK, width=9)
    # tea sprig: stem + three leaves
    line(d, [(520, 470), (640, 380), (760, 300)], 9)
    for cx, cy, rx, ry, rot in ((560, 330, 92, 42, -32), (700, 300, 86, 38, 8), (800, 250, 74, 34, -18)):
        leaf = Image.new("RGBA", (rx * 2 * SCALE, ry * 2 * SCALE), (0, 0, 0, 0))
        ld = ImageDraw.Draw(leaf)
        ld.ellipse((0, 0, rx * 2 * SCALE - 1, ry * 2 * SCALE - 1), fill=MINT, outline=INK, width=6 * SCALE)
        ld.line((int(rx * 0.3 * SCALE), int(ry * SCALE), int(rx * 1.7 * SCALE), int(ry * SCALE)), fill=INK, width=4 * SCALE)
        leaf = leaf.rotate(rot, expand=True, resample=Image.Resampling.BICUBIC)
        im.alpha_composite(leaf, (int(cx * SCALE - leaf.width / 2), int(cy * SCALE - leaf.height / 2)))
    # steam
    for x in (700, 800, 900):
        d.arc(scaled(x - 40, 400, x + 40, 480), 300, 120, fill=INK_SOFT, width=5 * SCALE)
        d.arc(scaled(x - 20, 330, x + 60, 410), 300, 120, fill=INK_SOFT, width=5 * SCALE)
    return im


def scene_two():
    """A takeaway milk tea cup with lid, straw and pearls."""
    im, d = canvas()
    # straw
    line(d, [(880, 180), (1010, 420)], 22, INK)
    line(d, [(880, 180), (1010, 420)], 10, (232, 168, 176, 255))
    # cup body (tapered)
    d.polygon(
        [(560 * SCALE, 400 * SCALE), (1060 * SCALE, 400 * SCALE), (990 * SCALE, 840 * SCALE), (630 * SCALE, 840 * SCALE)],
        fill=CREAM, outline=INK, width=11 * SCALE,
    )
    # milk tea fill
    d.polygon(
        [(594 * SCALE, 470 * SCALE), (1026 * SCALE, 470 * SCALE), (965 * SCALE, 800 * SCALE), (655 * SCALE, 800 * SCALE)],
        fill=TEA, outline=None,
    )
    # lid
    rounded(d, (520, 360, 1100, 430), radius=30, fill=(248, 240, 224, 255), outline=INK, width=11)
    rounded(d, (610, 330, 1010, 375), radius=22, fill=(248, 240, 224, 255), outline=INK, width=9)
    # pearls
    for i, (px, py, r) in enumerate(
        ((690, 780, 26), (760, 796, 24), (836, 782, 25), (910, 798, 23), (700, 732, 22), (855, 730, 24), (940, 758, 20))
    ):
        ellipse(d, (px - r, py - r, px + r, py + r), fill=PEARL, outline=None, width=0)
    # highlight
    d.arc(scaled(610, 470, 720, 700), 250, 110, fill=(255, 252, 244, 255), width=8 * SCALE)
    return im


def scene_three():
    """A finished cup with a paper sleeve and a heart."""
    im, d = canvas()
    d.polygon(
        [(600 * SCALE, 380 * SCALE), (1040 * SCALE, 380 * SCALE), (985 * SCALE, 840 * SCALE), (655 * SCALE, 840 * SCALE)],
        fill=CREAM, outline=INK, width=11 * SCALE,
    )
    d.polygon(
        [(668 * SCALE, 520 * SCALE), (980 * SCALE, 520 * SCALE), (944 * SCALE, 700 * SCALE), (702 * SCALE, 700 * SCALE)],
        fill=(236, 214, 190, 255), outline=INK, width=9,
    )
    ellipse(d, (586, 340, 1054, 430), fill=CREAM, outline=INK, width=11)
    # heart on the sleeve
    hx, hy, s = 808, 604, 34
    d.polygon(
        [
            (hx * SCALE, (hy + s) * SCALE),
            ((hx - s) * SCALE, (hy - s * 0.2) * SCALE),
            ((hx - s * 0.55) * SCALE, (hy - s) * SCALE),
            (hx * SCALE, (hy - s * 0.45) * SCALE),
            ((hx + s * 0.55) * SCALE, (hy - s) * SCALE),
            ((hx + s) * SCALE, (hy - s * 0.2) * SCALE),
        ],
        fill=(222, 112, 100, 255),
        outline=INK,
    )
    # steam and sparkles
    for x in (700, 930):
        d.arc(scaled(x - 45, 250, x + 45, 340), 300, 120, fill=INK_SOFT, width=5 * SCALE)
    for cx, cy, r in ((520, 300, 26), (1100, 330, 20), (1140, 520, 16)):
        d.line(scaled(cx - r, cy, cx + r, cy), fill=INK_SOFT, width=5 * SCALE)
        d.line(scaled(cx, cy - r, cx, cy + r), fill=INK_SOFT, width=5 * SCALE)
    return im


SCENES = [
    ("scene-tea-leaves", scene_one, "从一片茶叶开始。", "茶叶", 4.2),
    ("scene-milk-tea", scene_two, "加奶，加糖，加珍珠。", "奶茶", 4.6),
    ("scene-finish", scene_three, "一杯奶茶，做好了。", "完成", 4.0),
]


def main():
    ASSETS.mkdir(parents=True, exist_ok=True)
    scenes = []
    for name, draw, narration, title, duration in SCENES:
        im = draw()
        im = im.resize((W, H), Image.Resampling.LANCZOS)
        path = ASSETS / f"{name}.png"
        im.save(path)
        scenes.append(
            {
                "id": name,
                "title": title,
                "image": f"assets/{name}.png",
                "duration": duration,
                "narration": narration,
                "caption": True,
            }
        )
    project = {
        "version": 2,
        "title": "一杯奶茶的手绘过程",
        "style": "line-art",
        "spec": {"width": 1920, "height": 1080, "fps": 24},
        "caption_safe_ratio": 0.24,
        "final_hold_seconds": 0.9,
        "seed": 7,
        "audio": None,
        "subtitles": {
            "file": "audio/subtitles.srt",
            "source": "demo",
            "duration": round(sum(scene["duration"] for scene in scenes), 3),
            "cues": [
                {
                    "start": round(sum(s["duration"] for s in scenes[:i]), 3),
                    "end": round(sum(s["duration"] for s in scenes[: i + 1]), 3),
                    "text": scene["narration"],
                }
                for i, scene in enumerate(scenes)
            ],
        },
        "scenes": scenes,
    }
    (DEMO / "project.json").write_text(json.dumps(project, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"demo project written: {DEMO / 'project.json'}")


if __name__ == "__main__":
    main()
