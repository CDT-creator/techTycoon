"""The small pictures of the lab: one per station, and one per figure under the phone.

A family: one camera looking down from in front, one soft key light from the upper left, a rim light
from behind so they stand out on dark panels, and a few shared materials with one accent each.
Objects are about two units across, near the origin; the camera frames whatever it finds.
"""

import math
import random

import bpy

from kit import (
    Nodes,
    area,
    ball,
    box,
    brushed,
    circle,
    glass,
    glow,
    glow_fade,
    lathe,
    linear,
    made,
    paint,
    pipe,
    plate,
    ring,
    rod,
    rounded,
    wire,
)

OBJECTS = {}
EXPOSURE, LOOK = 0.55, 'AgX - High Contrast'


def thing(name):
    """Puts an object on the list."""

    def add(build):
        OBJECTS[name] = build
        return build

    return add


def light_table():
    """The lights every object shares."""
    area((-4.5, -4.5, 6.5), (0, 0, 0.6), 3.6, 640, '#fff4e6')
    area((5.0, 3.6, 3.4), (0, 0, 0.8), 2.4, 520, '#fff1e2')
    area((-4.6, 4.6, 2.6), (0, 0, 0.8), 1.6, 260, '#dfeeff')
    area((3.5, -6, 1.0), (0, 0, 0.8), 4, 110, '#ffe9d6')
    # A wide card behind and above: the bright sky that flat tops and metal reflect.
    area((0, 9, 5.6), (0, 0, 0.6), 11, 620, '#fff3e4', height=5)


class Shelf:
    """The materials the family shares, made fresh for each scene."""

    def __init__(self):
        self.ivory = paint('#efe4cf', 0.45, coat=0.25)
        self.brass = paint('#f2bd62', 0.26, metal=1.0)
        self.steel = paint('#e2e6e8', 0.3, metal=1.0)
        self.copper = paint('#f29a6a', 0.26, metal=1.0)
        self.graphite = paint('#4a4d52', 0.35, coat=0.4)
        self.coral = paint('#ee5a3a', 0.38, coat=0.4)
        self.ink = paint('#2a2622', 0.5)


def tilted(parts, turn, at=(0, 0, 0)):
    parts.place(at, turn)


@thing('drawing')
def set_square(m):
    green = paint('#3fc487', 0.25, coat=0.8)
    with made() as flat:
        plate(
            [(-1.1, -0.8), (1.25, -0.8), (-1.1, 1.15)],
            0.14,
            green,
            [[(-0.75, -0.45), (0.25, -0.45), (-0.75, 0.38)]],
            bevel=0.03,
        )
        for i in range(8):
            box(
                (0.035, 0.03, 0.2 if i % 2 else 0.13),
                m.ivory,
                (-0.8 + i * 0.22, -0.08, -0.78),
                bevel=0,
            )
        with made() as pencil:
            rod(0.14, 1.9, paint('#f2b632', 0.35, coat=0.5), steps=6, bevel=0.01)
            lathe([(0.14, 0), (0.05, -0.3)], paint('#edcfa0', 0.6), steps=24)
            lathe([(0.052, -0.3), (0, -0.44)], m.ink, steps=24)
            rod(0.145, 0.2, m.steel, (0, 0, 1.9))
            rod(0.135, 0.22, m.coral, (0, 0, 2.08), bevel=0.05)
        pencil.place((-0.55, -0.26, -0.42), (0, 48, 0))
    tilted(flat, (-32, 0, 14))


@thing('materials')
def swatches(m):
    leather = paint('#c2512f', 0.55, bump=0.7, scale=5)
    metal = brushed('#e6eaeb', 0.34, (1, 30, 30), 3)
    box((1.8, 1.8, 0.3), metal, (0.05, 0, 0), (0, 0, 28), bevel=0.07)
    box((1.8, 1.8, 0.28), leather, (0, 0, 0.33), (0, 0, 44), bevel=0.1)
    pane = glass('#7fe8d4', 0.02, clear=0.92)
    box((1.8, 1.8, 0.28), pane, (-0.02, 0, 0.64), (0, 0, 60), bevel=0.08)


@thing('display')
def screen_slab(m):
    with made() as slab:
        plate(rounded(2.3, 1.6, 0.2), 0.2, m.graphite, bevel=0.05)
        plate(
            rounded(2.08, 1.38, 0.12),
            0.05,
            glow_fade([(0, '#00a3c4'), (0.5, '#f0c66a'), (1, '#ff7a12')], 0.72, axis=0),
            at=(0, -0.1, 0),
            bevel=0.005,
        )
        for r in (0.3, 0.52):
            ring(r, 0.03, glow('#fff3dc', 1.1), (0, -0.14, 0), (90, 0, 0))
    tilted(slab, (-24, 0, 24))
    with made() as foot:
        box((0.36, 0.14, 1.0), m.steel, (0.1, 0.62, -1.15), (-26, 0, 0), bevel=0.04)
        rod(0.6, 0.1, m.graphite, (0.1, 0.3, -1.15), bevel=0.03)
    tilted(foot, (0, 0, 24))


@thing('optics')
def camera_lens(m):
    with made() as lens:
        lathe(
            [
                (0, 0),
                (0.92, 0),
                (0.92, 0.3),
                (1.0, 0.34),
                (1.0, 0.95),
                (0.95, 1.0),
                (0.95, 1.12),
                (1.08, 1.16),
                (1.08, 1.6),
                (0.92, 1.6),
                (0.72, 1.3),
                (0, 1.3),
            ],
            paint('#5a5560', 0.3, coat=0.5),
            bevel=0.02,
            steps=96,
        )
        for i in range(40):
            a = 2 * math.pi * i / 40
            box(
                (0.07, 0.05, 0.42),
                m.graphite,
                (1.0 * math.cos(a), 1.0 * math.sin(a), 0.44),
                (0, 0, math.degrees(a) + 90),
                bevel=0.01,
            )
        ring(1.0, 0.035, m.brass, (0, 0, 1.06))
        ring(0.92, 0.03, m.brass, (0, 0, 1.6))
        coat = Nodes('coating')
        coat.surface(
            Base_Color=linear('#3a0f4a'),
            Roughness=0.03,
            Coat_Weight=1.0,
            Specular_IOR_Level=1.0,
            Emission_Color=linear('#8a2fb0'),
            Emission_Strength=0.35,
        )
        lathe([(0.74, 1.3), (0.6, 1.42), (0.36, 1.52), (0, 1.56)], coat.material)
        ring(0.4, 0.05, glow('#ff8fd0', 0.7), (0, 0, 1.47))
    tilted(lens, (38, -20, 0))


@thing('core')
def processor(m):
    board = paint('#1f8a5c', 0.4, coat=0.5)
    with made() as chip:
        box((2.2, 2.2, 0.16), board, bevel=0.05)
        for i in range(5):
            for side in range(4):
                p = (-0.72 + i * 0.36, -0.98, 0.16)
                a = math.radians(side * 90)
                at = (
                    p[0] * math.cos(a) - p[1] * math.sin(a),
                    p[0] * math.sin(a) + p[1] * math.cos(a),
                    p[2],
                )
                box((0.2, 0.3, 0.06), m.brass, at, (0, 0, side * 90), bevel=0.01)
        box((1.5, 1.5, 0.2), m.graphite, (0, 0, 0.16), bevel=0.05)
        box((1.26, 1.26, 0.26), m.steel, (0, 0, 0.32), bevel=0.1)
        rod(0.34, 0.06, glow('#ff8a0a', 0.75), (0, 0, 0.56), bevel=0.01)
    tilted(chip, (14, 0, 38))


@thing('power')
def cell(m):
    sleeve = paint('#17a3a0', 0.28, coat=0.7)
    with made() as battery:
        rod(0.72, 2.0, sleeve, bevel=0.1, steps=96)
        rod(0.735, 0.34, m.copper, (0, 0, 1.72), bevel=0.05, steps=96)
        rod(0.735, 0.14, m.copper, (0, 0, 0.0), bevel=0.04, steps=96)
        rod(0.3, 0.24, m.copper, (0, 0, 2.02), bevel=0.05)
        bolt = [
            (0.12, 0.62),
            (-0.34, -0.1),
            (-0.04, -0.1),
            (-0.14, -0.62),
            (0.34, 0.14),
            (0.04, 0.14),
        ]
        plate(bolt, 0.22, paint('#ffe08a', 0.3, coat=0.4), at=(0, -0.68, 0.92), bevel=0.03)
    tilted(battery, (0, 14, 0))


@thing('features')
def drop_on_speaker(m):
    mustard = paint('#e0ac22', 0.4, coat=0.4)
    with made() as speaker:
        box((2.1, 2.1, 0.3), mustard, bevel=0.16)
        lathe(
            [(0.96, 0.3), (0.92, 0.46), (0.82, 0.46), (0.7, 0.4), (0.3, 0.32), (0, 0.32)],
            m.graphite,
            steps=96,
        )
        ring(0.92, 0.05, m.steel, (0, 0, 0.42))
        for x in (-0.87, 0.87):
            for y in (-0.87, 0.87):
                rod(0.09, 0.06, m.steel, (x, y, 0.29))
    tilted(speaker, (12, 0, 30))
    drop = [
        (0, 0),
        (0.24, 0.04),
        (0.44, 0.2),
        (0.5, 0.42),
        (0.42, 0.68),
        (0.24, 0.96),
        (0.09, 1.25),
        (0, 1.42),
    ]
    # Part paint, part glass: clear water would vanish at this size.
    water = glass('#38a9ee', 0.04, 1.5, clear=0.45)
    lathe(drop, water, (0.0, -0.05, 0.36))


@thing('software')
def window_tile(m):
    with made() as tile:
        plate(rounded(2.2, 1.8, 0.24), 0.22, paint('#5a66e0', 0.35, coat=0.6), bevel=0.06)
        plate(
            rounded(1.96, 1.2, 0.12, (0, -0.16)),
            0.05,
            paint('#e6e8ff', 0.4, coat=0.3),
            at=(0, -0.11, 0),
            bevel=0.01,
        )
        plate(
            rounded(0.9, 0.14, 0.07, (-0.45, 0.68)),
            0.05,
            paint('#b9c0ff', 0.4),
            at=(0, -0.11, 0),
            bevel=0.01,
        )
        for z, wide in ((0.14, 1.1), (-0.14, 0.7)):
            plate(
                rounded(wide, 0.12, 0.06, (-0.82 + wide / 2, z)),
                0.04,
                paint('#8a93ea', 0.4),
                at=(0, -0.14, 0),
                bevel=0.01,
            )
        arrow = [
            (0, 0),
            (0, -1.12),
            (0.27, -0.87),
            (0.46, -1.28),
            (0.68, -1.18),
            (0.49, -0.78),
            (0.84, -0.74),
        ]
        plate(arrow, 0.2, m.coral, at=(0.2, -0.38, 0.06), bevel=0.05)
    tilted(tile, (-20, 0, 22))


@thing('brand')
def paint_tin(m):
    berry = paint('#e8265e', 0.12, coat=1.0)
    lathe(
        [
            (0, 0),
            (0.86, 0),
            (0.86, 1.5),
            (0.92, 1.54),
            (0.92, 1.62),
            (0.78, 1.62),
            (0.78, 1.45),
            (0, 1.45),
        ],
        m.steel,
        bevel=0.02,
        steps=96,
    )
    rod(0.785, 0.1, berry, (0, 0, 1.45), bevel=0.0, steps=96)
    ring(0.87, 0.075, berry, (0, 0, 1.6))
    for angle, long in ((-128, 0.55), (-108, 1.0), (-88, 0.7), (-66, 1.2), (-46, 0.45)):
        a = math.radians(angle)
        x, y = 0.9 * math.cos(a), 0.9 * math.sin(a)
        rod(0.11, long, berry, (x, y, 1.6 - long), bevel=0.0)
        ball(0.135, berry, (x, y, 1.5 - long))
    with made() as brush:
        rod(0.1, 1.5, m.brass, (0, 0, 0.5), bevel=0.04)
        box((0.5, 0.2, 0.36), m.ink, (0, 0, 0.2), bevel=0.05)
    brush.place((0.1, 0.1, 1.2), (-10, 28, 0))


@thing('sheet')
def checklist(m):
    tick = paint('#2fae74', 0.35, coat=0.4)
    with made() as board:
        plate(rounded(1.8, 2.3, 0.16), 0.14, paint('#a5673a', 0.45, coat=0.3), bevel=0.04)
        plate(rounded(1.54, 1.95, 0.05, (0, -0.07)), 0.05, m.ivory, at=(0, -0.09, 0), bevel=0.01)
        plate(rounded(0.8, 0.3, 0.1, (0, 1.05)), 0.16, m.brass, at=(0, -0.12, 0), bevel=0.04)
        for z in (0.52, 0.08, -0.36):
            wire(
                [(-0.62, -0.17, z), (-0.5, -0.17, z - 0.13), (-0.26, -0.17, z + 0.17)],
                0.05,
                tick,
                smooth=False,
            )
            plate(
                rounded(0.78, 0.11, 0.05, (0.26, z)),
                0.04,
                paint('#a89c88', 0.5),
                at=(0, -0.13, 0),
                bevel=0.01,
            )
        wire(
            [
                (-0.6, -0.15, -0.82),
                (-0.42, -0.15, -0.68),
                (-0.36, -0.15, -0.9),
                (-0.16, -0.15, -0.68),
                (-0.1, -0.15, -0.88),
                (0.12, -0.15, -0.8),
            ],
            0.035,
            paint('#2f56b8', 0.4),
        )
        with made() as pen:
            rod(0.12, 1.35, paint('#26476b', 0.2, coat=1.0), bevel=0.03)
            rod(0.125, 0.12, m.brass, (0, 0, 0.12))
            lathe([(0.11, 0), (0.02, -0.34)], m.brass)
        pen.place((0.3, -0.32, -0.66), (0, 38, 0))
    tilted(board, (-24, 0, 16))


@thing('locked')
def padlock(m):
    with made() as page:
        plate(rounded(1.7, 1.8, 0.12), 0.1, m.ivory, bevel=0.03)
        plate(rounded(1.7, 0.42, 0.1, (0, 0.7)), 0.12, m.coral, at=(0, -0.02, 0), bevel=0.03)
        for i in range(4):
            for k in range(3):
                box(
                    (0.2, 0.03, 0.17),
                    paint('#b7aa94', 0.6),
                    (-0.57 + i * 0.38, -0.06, 0.14 - k * 0.32),
                    bevel=0.02,
                )
    page.place((-0.42, 0.55, 1.15), (-12, -8, 14))
    with made() as lock:
        box((1.35, 0.55, 1.1), m.brass, bevel=0.16)
        arch = [
            (0.42 * math.cos(math.radians(a)), 0, 1.42 + 0.44 * math.sin(math.radians(a)))
            for a in range(0, 181, 15)
        ]
        wire([(0.42, 0, 0.9), *arch, (-0.42, 0, 0.9)], 0.12, m.steel, smooth=False)
        rod(0.13, 0.05, m.ink, (0, -0.255, 0.62), (90, 0, 0))
        box((0.1, 0.05, 0.3), m.ink, (0, -0.28, 0.3), bevel=0.01)
    lock.place((0.42, -0.25, 0), (0, 0, 20))


@thing('rival')
def wrapped_phone(m):
    paper = paint('#8ea3b8', 0.6, wear=0.1, bump=0.25, scale=2)
    with made() as phone:
        plate(rounded(1.24, 2.5, 0.22), 0.24, paint('#30333c', 0.12, coat=1.0), bevel=0.07)
        plate(rounded(0.5, 0.42, 0.2, (-0.24, 0.94)), 0.1, m.graphite, at=(0, -0.13, 0), bevel=0.03)
        ring(0.13, 0.035, m.steel, (-0.3, -0.19, 0.94), (90, 0, 0))
        rod(0.12, 0.03, paint('#121826', 0.05, coat=1.0), (-0.3, -0.17, 0.94), (90, 0, 0))
        rod(0.045, 0.03, glow('#ffe2a8', 1.5), (-0.08, -0.17, 0.94), (90, 0, 0))
        # The paper covers the rest, torn along its upper edge.
        torn = [
            (-0.68, 0.5),
            (-0.5, 0.34),
            (-0.3, 0.52),
            (-0.08, 0.3),
            (0.16, 0.5),
            (0.36, 0.36),
            (0.52, 0.56),
            (0.68, 0.44),
        ]
        plate(
            [(0.68, -1.2), (0.62, -1.31), (-0.62, -1.31), (-0.68, -1.2), *torn],
            0.38,
            paper,
            bevel=0.05,
        )
        cord = m.coral
        box((1.42, 0.44, 0.07), cord, (0, 0, -0.52), bevel=0.03)
        box((0.07, 0.44, 1.72), cord, (0, 0, -1.34), bevel=0.03)
        for side in (-1, 1):
            wire(
                [
                    (0, -0.24, -0.48),
                    (side * 0.36, -0.36, -0.2),
                    (side * 0.44, -0.32, -0.5),
                    (0, -0.24, -0.48),
                ],
                0.045,
                cord,
                closed=True,
            )
    tilted(phone, (-18, 10, 26))


@thing('money')
def coins(m):
    gold, edge = paint('#f0b548', 0.24, metal=1.0), paint('#c98a2c', 0.35, metal=1.0)
    for x, y, count in ((-0.5, 0.3, 7), (0.62, 0.35, 4), (0.12, -0.6, 3)):
        for i in range(count):
            at = (x + random.uniform(-0.04, 0.04), y + random.uniform(-0.04, 0.04), i * 0.21)
            rod(0.58, 0.18, edge, at, bevel=0.03, steps=64)
            rod(0.52, 0.195, gold, at, bevel=0.02, steps=64)
        ring(0.42, 0.025, edge, (at[0], at[1], at[2] + 0.19))


@thing('hours')
def clock(m):
    with made() as face:
        pipe(1.1, 0.92, 0.36, m.brass, (0, 0.18, 0), (90, 0, 0), bevel=0.05, steps=96)
        rod(0.95, 0.2, m.ivory, (0, 0.16, 0), (90, 0, 0), bevel=0.0, steps=96)
        for i in range(12):
            a = math.radians(i * 30)
            long = 0.2 if i % 3 == 0 else 0.1
            r = 0.84 - long
            box(
                (0.07, 0.04, long),
                m.ink,
                (math.sin(a) * r, -0.05, math.cos(a) * r),
                (0, math.degrees(a), 0),
                bevel=0,
            )
        box((0.11, 0.05, 0.5), m.ink, (0, -0.08, 0), (0, -52, 0), bevel=0.02)
        box((0.08, 0.05, 0.72), m.ink, (0, -0.12, 0), (0, 18, 0), bevel=0.02)
        rod(0.1, 0.16, m.coral, (0, 0.0, 0), (90, 0, 0), bevel=0.02)
    tilted(face, (-20, 0, 18))


@thing('weight')
def brass_weight(m):
    lathe(
        [
            (0, 0),
            (0.95, 0),
            (0.95, 1.1),
            (0.88, 1.2),
            (0.34, 1.32),
            (0.22, 1.42),
            (0.2, 1.62),
            (0.38, 1.76),
            (0.46, 1.95),
            (0.38, 2.14),
            (0.16, 2.24),
            (0, 2.25),
        ],
        m.brass,
        bevel=0.03,
        steps=96,
    )
    ring(0.95, 0.045, m.brass, (0, 0, 0.18))
    ring(0.95, 0.045, m.brass, (0, 0, 0.98))


@thing('thickness')
def calipers(m):
    with made() as tool:
        plate([(-1.3, 0.28), (1.5, 0.28), (1.5, 0.62), (-1.3, 0.62)], 0.16, m.steel, bevel=0.03)
        plate(
            [(-1.3, 0.62), (-1.3, -0.95), (-1.12, -1.05), (-0.86, 0.1), (-0.86, 0.62)],
            0.2,
            m.steel,
            bevel=0.04,
        )
        plate(
            [
                (-0.24, 0.72),
                (-0.24, 0.1),
                (0.02, -1.05),
                (0.2, -0.95),
                (0.2, 0.05),
                (0.72, 0.05),
                (0.72, 0.72),
            ],
            0.28,
            m.coral,
            bevel=0.04,
        )
        for i in range(8):
            box(
                (0.035, 0.03, 0.18 if i % 2 else 0.12),
                m.ink,
                (0.82 + i * 0.09, -0.09, 0.3),
                bevel=0,
            )
        # The slab being measured.
        plate(
            rounded(0.86, 0.62, 0.08, (-0.55, -0.55)),
            0.8,
            paint('#36b7a6', 0.3, coat=0.5),
            at=(0, 0.1, 0),
            bevel=0.06,
        )
    tilted(tool, (-24, 0, 20))


@thing('heat')
def thermometer(m):
    red = paint('#f0402c', 0.2, coat=1.0)
    with made() as gauge:
        plate(rounded(1.2, 2.7, 0.56), 0.22, m.ivory, bevel=0.06)
        plate(
            rounded(0.32, 2.0, 0.16, (-0.08, 0.12)),
            0.1,
            paint('#cfc3ad', 0.5),
            at=(0, -0.1, 0),
            bevel=0.02,
        )
        rod(0.12, 1.5, red, (-0.08, -0.17, -0.8), bevel=0.05)
        ball(0.36, red, (-0.08, -0.2, -1.14))
        for i in range(6):
            box(
                (0.2 if i % 2 else 0.13, 0.04, 0.06),
                m.ink,
                (0.26, -0.11, -0.35 + i * 0.25),
                bevel=0,
            )
    tilted(gauge, (-20, 16, 20))


@thing('speed')
def dial(m):
    with made() as gauge:
        pipe(1.12, 0.96, 0.34, m.steel, (0, 0.17, 0), (90, 0, 0), bevel=0.05, steps=96)
        rod(0.98, 0.2, paint('#33363c', 0.4), (0, 0.14, 0), (90, 0, 0), bevel=0, steps=96)
        colours = ['#2fc4b0', '#2fc4b0', '#a5cf4a', '#f2b632', '#f2803a', '#ee4a34']
        for i, colour in enumerate(colours):
            a0, a1 = (math.radians(-125 + 250 * (i + k) / 6) for k in (0.06, 0.94))
            arc = [a0 + (a1 - a0) * t / 6 for t in range(7)]
            outline = [(math.sin(a) * 0.86, math.cos(a) * 0.86) for a in arc]
            outline += [(math.sin(a) * 0.6, math.cos(a) * 0.6) for a in reversed(arc)]
            plate(outline, 0.06, glow_paint(colour), at=(0, -0.09, 0), bevel=0.005)
        with made() as needle:
            plate(
                [(-0.09, -0.2), (0.09, -0.2), (0.03, 0.78), (-0.03, 0.78)],
                0.07,
                m.ivory,
                at=(0, 0, 0),
                bevel=0.01,
            )
        needle.place((0, -0.2, 0), (0, 48, 0))
        rod(0.15, 0.16, m.brass, (0, -0.12, 0), (90, 0, 0), bevel=0.03)
    tilted(gauge, (-20, 0, 18))


def glow_paint(colour):
    """Paint with a little light of its own, so small marks keep their colour."""
    n = Nodes('glow paint')
    n.surface(
        Base_Color=linear(colour),
        Roughness=0.4,
        Emission_Color=linear(colour),
        Emission_Strength=0.35,
    )
    return n.material


@thing('space')
def cutaway(m):
    shell = m.ivory
    with made() as case:
        box((2.0, 2.0, 0.16), shell, bevel=0.03)
        box((2.0, 0.16, 1.5), shell, (0, 0.92, 0), bevel=0.03)
        box((0.16, 1.68, 1.5), shell, (-0.92, 0, 0), bevel=0.03)
        box((0.16, 0.54, 1.5), shell, (0.92, 0.57, 0), bevel=0.03)
        box((0.7, 0.16, 0.5), shell, (-0.65, -0.92, 0), bevel=0.03)
        box((0.95, 1.45, 0.62), paint('#1fb0a4', 0.35, coat=0.5), (-0.3, 0.05, 0.17), bevel=0.06)
        box((0.6, 0.62, 0.95), m.coral, (0.48, 0.44, 0.17), bevel=0.06)
        box((0.6, 0.68, 0.36), m.brass, (0.5, -0.32, 0.17), bevel=0.05)
        box((0.9, 0.7, 0.32), paint('#f2b632', 0.35, coat=0.5), (-0.3, 0.38, 0.8), bevel=0.06)
    tilted(case, (0, 0, 32))


@thing('cost')
def price_tag(m):
    with made() as tag:
        outline = [
            (-0.75, -1.25),
            (0.75, -1.25),
            (0.75, 0.55),
            (0.32, 1.15),
            (-0.32, 1.15),
            (-0.75, 0.55),
        ]
        plate(outline, 0.2, m.coral, [circle(0.17, (0, 0.72))], bevel=0.06)
        ring(0.2, 0.055, m.brass, (0, -0.1, 0.72), (90, 0, 0))
        ring(0.2, 0.055, m.brass, (0, 0.1, 0.72), (90, 0, 0))
        text = bpy.data.curves.new('sign', 'FONT')
        text.body, text.size, text.extrude, text.bevel_depth = '$', 1.5, 0.05, 0.02
        text.align_x, text.offset = 'CENTER', 0.03
        sign = bpy.data.objects.new('sign', text)
        bpy.context.scene.collection.objects.link(sign)
        sign.data.materials.append(m.ivory)
        sign.location, sign.rotation_euler = (0, -0.13, -0.92), (math.radians(90), 0, 0)
        wire(
            [
                (0, -0.02, 0.72),
                (0.05, -0.3, 1.0),
                (0.3, -0.1, 1.45),
                (0.75, 0.1, 1.5),
                (0.95, 0.1, 1.2),
            ],
            0.05,
            m.ivory,
        )
    tilted(tag, (-20, -20, 18))
