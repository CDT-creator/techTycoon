"""The places where a phone is tried and made: the test lab and the factory."""

import math

from mathutils import Vector

from kit import (
    area,
    ball,
    box,
    brushed,
    glow,
    glow_fade,
    lathe,
    made,
    paint,
    plate,
    ring,
    rod,
    rounded,
    sheet,
    spot,
    wire,
)
from rooms import PHONE, room, stage


def handset(shell, screen, wide=0.72, tall=1.4, thick=0.12):
    """A plain phone, standing on its short edge and facing the camera."""
    plate(rounded(wide, tall, 0.13, (0, tall / 2)), thick, shell, bevel=0.03)
    face = rounded(wide * 0.86, tall * 0.8, 0.04, (0, tall / 2))
    plate(face, 0.02, screen, at=(0, -thick / 2 - 0.005, 0), bevel=0.004)


def hall(floor, wall, back_y, left, right, top=9.0):
    """A long hall seen over the bench: its floor lies at -3.4."""
    low = -3.4
    sheet([(left, -12, low), (right, -12, low), (right, back_y, low), (left, back_y, low)], floor)
    sheet(
        [(left, back_y, low), (right, back_y, low), (right, back_y, top), (left, back_y, top)], wall
    )
    sheet([(left, -12, low), (left, back_y, low), (left, back_y, top), (left, -12, top)], wall)


@room('testlab', '#2a8f88', 0.12, 0.3)
def testlab(cam):
    """Teal. A climate chamber with a warm window, a phone falling in its tower, a pen recorder."""
    stage(
        cam,
        paint('#1f6d66', 0.6, wear=0.2, scale=0.5),
        paint('#12403c', 0.3, wear=0.2, coat=0.3),
    )
    enamel, steel = paint('#a9d6cb', 0.35, coat=0.5, wear=0.06), brushed('#b9cfca', 0.26)
    black = paint('#0b211f', 0.35, coat=0.5)

    # The climate chamber: an enamelled cabinet, and three phones baking behind its window.
    with made() as chamber:
        box((4.4, 1.6, 4.9), enamel, (0, 0.8, 0), bevel=0.22)
        plate(rounded(3.5, 2.7, 0.5, (0, 2.95)), 0.24, black, at=(0, -0.04, 0), bevel=0.06)
        warm = glow_fade([(0, '#ff8a2c'), (1, '#ffd08a')], 1.25)
        plate(rounded(3.1, 2.3, 0.36, (0, 2.95)), 0.06, warm, at=(0, -0.16, 0), bevel=0.01)
        for i in range(3):
            plate(
                rounded(0.62, 1.25, 0.12, (-0.95 + i * 0.95, 2.72)),
                0.08,
                paint('#3a1406', 0.5),
                at=(0, -0.24, 0),
                bevel=0.02,
            )
        box((3.1, 0.1, 0.09), steel, (0, -0.25, 1.98), bevel=0.02)
        box((0.16, 0.3, 1.5), steel, (2.02, -0.15, 2.2), bevel=0.06)
        box((1.5, 0.06, 0.62), black, (-0.95, -0.02, 0.62), bevel=0.04)
        for i in range(3):
            box((0.24, 0.04, 0.34), glow('#ff9d4a', 2.4), (-1.35 + i * 0.36, -0.06, 0.76), bevel=0)
        for x in (0.6, 1.25):
            rod(0.24, 0.16, steel, (x, 0, 0.93), (90, 0, 0), bevel=0.03)
    chamber.place((cam.x(0.105, 3.0), 3.0, 0), (0, 0, 14), 0.9)

    # Phones waiting their turn in a rack, screens lit.
    with made() as rack:
        box((3.4, 0.9, 0.2), black, bevel=0.05)
        for i in range(4):
            with made() as one:
                handset(black, glow(('#d9fff4', '#9fe9d8')[i % 2], 0.6))
            one.place((-1.2 + i * 0.8, 0.1, 0.16), (-14, 0, 0))
        box((3.4, 0.08, 0.36), steel, (0, -0.42, 0), bevel=0.03)
    rack.place((cam.x(0.14, -0.4), -0.4, 0), (0, 0, 12), 0.8)

    # The drop tower in the gap: rails with a scale, and a phone on its way down to a steel plate.
    x = cam.x(0.525, 1.8)
    box((2.3, 1.7, 0.3), steel, (x, 1.8, 0), bevel=0.05)
    for i in range(6):
        stripe = (paint('#e9b23c', 0.5), black)[i % 2]
        box((0.38, 0.04, 0.24), stripe, (x - 0.95 + i * 0.38, 0.93, 0.03), bevel=0)
    for dx in (-0.85, 0.85):
        box((0.16, 0.16, 7), steel, (x + dx, 2.2, 0.3), bevel=0.02)
    for i in range(14):
        wide = 0.5 if i % 4 == 0 else 0.28
        box(
            (wide, 0.04, 0.05),
            glow('#d8fff5', 0.7),
            (x - 0.98 - wide / 2, 2.2, 0.7 + i * 0.34),
            bevel=0,
        )
    box((2.0, 0.34, 0.3), black, (x, 2.2, 4.15), bevel=0.05)
    with made() as falling:
        handset(paint('#e8efe9', 0.3, coat=0.6), glow('#9fe9d8', 0.7), 0.8, 1.6)
    falling.place((x - 0.3, 2.0, 1.7), (0, 24, 18))

    # The pen recorder: a drum of paper with a line that will not lie flat.
    with made() as recorder:
        box((2.3, 1.5, 0.5), black, bevel=0.08)
        rod(0.52, 1.9, paint('#e6f0e4', 0.8), (-0.95, 0, 0.95), (0, 90, 0), bevel=0.02)
        for x0 in (-1.02, 0.95):
            rod(0.56, 0.08, steel, (x0, 0, 0.95), (0, 90, 0), bevel=0.01)
        points = []
        for i in range(19):
            a = math.radians(-78 + 6 * math.sin(i * 1.9) * (1 + (i % 5) * 0.8))
            points.append((-0.85 + i * 0.094, 0.54 * math.sin(a), 0.95 + 0.54 * math.cos(a)))
        wire(points, 0.045, paint('#e8421c', 0.5))
    recorder.place((cam.x(0.262, 1.4), 1.4, 0), (0, 0, 10), 0.95)

    # A bench lamp out of the picture, and the pool on the wall behind the phone.
    spot((-4.5, -1, 7), (cam.x(PHONE, 7), 7, 2.2), 50, 1500, '#e6fff6', edge=1, size=0.6)
    area((-8, -5, 6), (-3, 1, 1), 2, 420, '#e6fff8')
    area((cam.x(0.1, 1), 1.0, 2.6), (cam.x(0.16, -1), -1, 0), 1.6, 40, '#ffb066')


@room('factory', '#2f6188', 0.10, 0.25)
def factory(cam):
    """Steel blue under amber lamps. A robot arm sets phones on a belt that runs far away."""
    steel, dark = brushed('#a8bccb', 0.28), paint('#0e1c2a', 0.4, coat=0.4)
    hall(
        paint('#1d3a54', 0.25, wear=0.3, coat=0.4),
        paint('#285475', 0.7, wear=0.2, scale=0.3),
        34,
        -26,
        40,
    )
    amber = paint('#e2952a', 0.35, coat=0.6, wear=0.08)

    # High windows at the far end, and two rows of lamps that meet there.
    here = cam.x(0.40, 34)
    for i in range(5):
        box((2.5, 0.2, 5.2), glow('#7fb4dd', 0.42), (here - 6 + i * 3.0, 33.8, 0.2), bevel=0)
    for i in range(7):
        y = 5 + i * 4.2
        for x in (-5.4, 1.2):
            at = (x + (y + 11) * 0.02, y, 6.1)
            lathe([(0.1, 0.62), (0.2, 0.5), (0.62, 0), (0.56, 0)], dark, at)
            ball(0.3, glow('#ffb04a', 26), (at[0], y, 5.95), steps=24)
            rod(0.03, 6, dark, (at[0], y, 6.7), steps=12)

    # The belt, running away from the camera, with phones face up on it.
    start, end = Vector((cam.x(0.075, -3), -3, 0.1)), Vector((cam.x(0.43, 33), 33, 0.1))
    way = end - start
    turn = -math.degrees(math.atan2(way.x, way.y))
    with made() as belt:
        box((2.5, way.length, 0.2), dark, (0, way.length / 2, -0.2), bevel=0.04)
        for side in (-1.36, 1.36):
            box((0.18, way.length, 0.34), steel, (side, way.length / 2, -0.24), bevel=0.04)
        for i in range(16):
            y = 1.2 + i * 2.1
            for part, lift in ((dark, 0), (glow('#cfe8ff', 0.7), 0.09)):
                size = (1.0, 1.75, 0.1) if lift == 0 else (0.86, 1.4, 0.02)
                box(size, part, (0, y, 0.01 + lift), bevel=0.04)
        for i in range(8):
            box((0.24, 0.24, 3.2), steel, (0, 2 + i * 4.5, -3.4), bevel=0.02)
    belt.place(start, (0, 0, turn))

    # The robot arm, reaching over the belt with a phone in its fingers.
    with made() as robot:
        rod(1.0, 0.5, dark, bevel=0.08)
        rod(0.72, 0.8, amber, (0, 0, 0.5), bevel=0.1)
        joints = [Vector((0, 0, 1.5)), Vector((-0.75, 0, 3.75)), Vector((1.75, 0, 4.5))]
        for a, b, thick in ((joints[0], joints[1], 0.36), (joints[1], joints[2], 0.27)):
            wire([a, b], thick, amber, smooth=False)
        for p, r in zip(joints, (0.6, 0.52, 0.4), strict=True):
            rod(r, 1.1, dark, (p.x, 0.55, p.z), (90, 0, 0), bevel=0.06)
            rod(r * 0.6, 1.2, amber, (p.x, 0.6, p.z), (90, 0, 0), bevel=0.06)
        wire([joints[2], joints[2] + Vector((0.1, 0, -1.0))], 0.17, steel, smooth=False)
        box((1.05, 0.5, 0.2), dark, (1.85, 0, 3.3), bevel=0.05)
        for dx in (-0.42, 0.42):
            box((0.12, 0.4, 0.5), steel, (1.85 + dx, 0, 2.86), bevel=0.02)
        box((0.8, 1.5, 0.1), paint('#e9eef2', 0.3, coat=0.5), (1.85, 0, 2.8), bevel=0.04)
    robot.place((cam.x(0.065, 4.4), 4.4, -0.9), (0, 0, -8), 0.94)

    # The inspection place in the gap: a ring of light over a phone on a steel table.
    x = cam.x(0.498, 2.4)
    box((2.6, 2.0, 0.22), steel, (x, 2.4, 0.1), bevel=0.05)
    box((2.2, 1.6, 3.4), dark, (x, 2.4, -3.3), bevel=0.05)
    rod(0.09, 3.7, steel, (x + 1.0, 2.9, 0.3))
    wire([(x + 1.0, 2.9, 3.6), (x + 0.6, 2.8, 3.75), (x, 2.4, 3.4)], 0.08, steel)
    ring(0.74, 0.14, glow('#f3f9ff', 5), (x, 2.4, 2.95), (32, 0, 0))
    ring(0.74, 0.19, dark, (x, 2.45, 3.05), (32, 0, 0))
    with made() as sample:
        handset(paint('#dfe7ee', 0.3, coat=0.5), glow('#bcd9f2', 0.5), 0.9, 1.7)
    sample.place((x, 2.3, 0.36), (-28, 0, -10))
    area((x, 2.2, 2.7), (x, 2.4, 0.3), 1.2, 60, '#f3f9ff')

    spot((-4, 2, 8), (cam.x(PHONE, 16), 16, -1), 60, 2600, '#ffc987', edge=1, size=0.8)
    area((-8, -5, 6), (-3, 3, 1), 2.4, 520, '#cfe4f7')
    area((cam.x(0.05, 2), 1.5, 6.5), (cam.x(0.1, 4), 4, 1), 1.6, 220, '#ffbf73')
