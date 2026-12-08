"""Extracts the outlines of the words used in the "name to logo" reel
(src/logos/LogoReel.tsx) into src/logos/words.json.

Each word is shaped with HarfBuzz (so Arabic letters join properly), then
every glyph's contours are flattened into point lists in pixels, with the
baseline at y = 0 and y pointing down. Holes keep their winding, so the
shapes can be filled with the nonzero rule and morphed point by point.

Run with: pip install fonttools brotli uharfbuzz && python3 scripts/make-word-outlines.py
"""

import io
import json
import math
from pathlib import Path

import uharfbuzz as hb
from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
FONTS = ROOT / 'assets/word-fonts'
OUT = ROOT / 'src/logos/words.json'

WORDS = [
    {'id': 'serif', 'text': 'asr', 'font': 'playfair-display-latin-900-normal.woff2', 'size': 500},
    {'id': 'arabic', 'text': 'عصر', 'font': 'lalezar-arabic-400-normal.woff2', 'size': 430},
    {'id': 'doc', 'text': 'DOC', 'font': 'montserrat-latin-900-normal.woff2', 'size': 300},
    {'id': 'condensed', 'text': 'asr', 'font': 'anton-latin-400-normal.woff2', 'size': 560},
    {'id': 'wordmark', 'text': 'Al.Asr_Doc', 'font': 'montserrat-latin-800-normal.woff2', 'size': 132},
]

STEP_PX = 2.5  # maximum length of a flattened curve segment


class FlatPen(BasePen):
    def __init__(self, glyph_set, step):
        super().__init__(glyph_set)
        self.step = step
        self.contours = []
        self.cur = None

    def _moveTo(self, p):
        self.cur = [p]

    def _lineTo(self, p):
        self.cur.append(p)

    def _curveToOne(self, p1, p2, p3):
        p0 = self.cur[-1]
        n = max(4, math.ceil((math.dist(p0, p1) + math.dist(p1, p2) + math.dist(p2, p3)) / self.step))
        for i in range(1, n + 1):
            t = i / n
            u = 1 - t
            self.cur.append(
                (
                    u**3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * p3[0],
                    u**3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * p3[1],
                )
            )

    def _qCurveToOne(self, p1, p2):
        p0 = self.cur[-1]
        n = max(3, math.ceil((math.dist(p0, p1) + math.dist(p1, p2)) / self.step))
        for i in range(1, n + 1):
            t = i / n
            u = 1 - t
            self.cur.append((u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]))

    def _closePath(self):
        if self.cur and len(self.cur) > 2:
            if math.dist(self.cur[0], self.cur[-1]) < 1e-6:
                self.cur.pop()
            self.contours.append(self.cur)
        self.cur = None

    _endPath = _closePath


def signed_area(pts):
    return 0.5 * sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts)))


def bbox(pts):
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    return [round(min(xs), 1), round(min(ys), 1), round(max(xs), 1), round(max(ys), 1)]


def extract(spec):
    ttf = TTFont(FONTS / spec['font'])
    ttf.flavor = None
    raw = io.BytesIO()
    ttf.save(raw)
    face = hb.Face(raw.getvalue())
    font = hb.Font(face)
    scale = spec['size'] / face.upem

    buf = hb.Buffer()
    buf.add_str(spec['text'])
    buf.guess_segment_properties()
    hb.shape(font, buf, {'kern': True, 'liga': True})

    order = ttf.getGlyphOrder()
    glyph_set = ttf.getGlyphSet()
    glyphs = []
    pen_x = 0
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        pen = FlatPen(glyph_set, STEP_PX / scale)
        glyph_set[order[info.codepoint]].draw(pen)
        contours = []
        for c in pen.contours:
            pts = [[round((pen_x + pos.x_offset + x) * scale, 1), round(-(pos.y_offset + y) * scale, 1)] for x, y in c]
            contours.append({'pts': pts, 'area': round(signed_area(pts), 1), 'bbox': bbox(pts)})
        all_pts = [p for c in contours for p in c['pts']]
        glyphs.append(
            {
                'cluster': info.cluster,
                'char': spec['text'][info.cluster],
                'advance': round(pos.x_advance * scale, 1),
                'x': round(pen_x * scale, 1),
                'bbox': bbox(all_pts) if all_pts else None,
                'contours': contours,
            }
        )
        pen_x += pos.x_advance
    all_pts = [p for g in glyphs for c in g['contours'] for p in c['pts']]
    return {'id': spec['id'], 'text': spec['text'], 'direction': buf.direction, 'bbox': bbox(all_pts), 'glyphs': glyphs}


words = [extract(w) for w in WORDS]
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps({w['id']: w for w in words}, ensure_ascii=False, separators=(',', ':')))
for w in words:
    print(w['id'], w['direction'], 'bbox', w['bbox'], [(g['char'], g['cluster'], len(g['contours']), [c['area'] > 0 for c in g['contours']]) for g in w['glyphs']])
print(f'{OUT.relative_to(ROOT)}: {OUT.stat().st_size // 1024} KB')
