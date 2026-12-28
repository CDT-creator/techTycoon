"""Small pictures of a phone on its way: prototype, tests, factory, parcels, and its days."""

import math

from kit import (
    ball,
    box,
    circle,
    glass,
    lathe,
    made,
    paint,
    pipe,
    plate,
    rod,
    rounded,
    solid,
    wire,
)
from objects import glow_paint, thing, tilted

CARD, TAPE = '#c98f55', '#f0d9ae'


@thing('prototype')
def bare_phone(m):
    """A phone with nothing on: board, cell and chip in sight, and wires that go nowhere yet."""
    with made() as phone:
        plate(rounded(1.5, 2.5, 0.2), 0.12, paint('#1f8a5c', 0.4, coat=0.5), bevel=0.03)
        plate(rounded(1.0, 1.15, 0.1, (-0.12, -0.5)), 0.2, m.steel, at=(0, -0.14, 0), bevel=0.05)
        plate(rounded(1.0, 0.24, 0.05, (-0.12, -0.02)), 0.22, m.coral, at=(0, -0.15, 0), bevel=0.02)
        plate(rounded(0.6, 0.6, 0.06, (-0.32, 0.72)), 0.2, m.graphite, at=(0, -0.13, 0), bevel=0.04)
        rod(0.22, 0.24, m.graphite, (0.38, -0.05, 0.86), (90, 0, 0), bevel=0.04)
        rod(0.13, 0.05, paint('#7fb8ff', 0.05, coat=1.0), (0.38, -0.27, 0.86), (90, 0, 0))
        for i in range(4):
            box((0.12, 0.1, 0.16), m.brass, (0.58, -0.1, 0.32 - i * 0.26), bevel=0.02)
    phone.place((-0.25, 0, 0), (-20, 0, 18))
    for colour, reach, rise in (('#f0402c', 1.05, 0.65), ('#f2b632', 1.3, 0.1)):
        loop = [(0.3, -0.3, rise), (reach, -0.45, rise + 0.35), (reach + 0.15, -0.3, -0.5)]
        wire([*loop, (reach - 0.35, -0.4, -1.15)], 0.075, paint(colour, 0.4, coat=0.4))


@thing('testlab')
def under_the_glass(m):
    """A phone looked at closely."""
    with made() as phone:
        plate(rounded(1.3, 2.3, 0.22), 0.2, m.graphite, bevel=0.06)
        plate(rounded(1.1, 1.9, 0.1), 0.05, paint('#cdeee6', 0.3), at=(0, -0.1, 0), bevel=0.01)
        for z, wide in ((0.6, 0.6), (0.35, 0.8), (-0.65, 0.7)):
            box((wide, 0.03, 0.1), paint('#6fb0a4', 0.5), (0, -0.13, z), bevel=0.01)
    phone.place((-0.35, 0.4, 0.1), (-22, 0, 12))
    with made() as lens:
        teal = paint('#17a89c', 0.3, coat=0.7)
        pipe(0.86, 0.68, 0.24, teal, (0, 0.12, 0), (90, 0, 0), bevel=0.05, steps=96)
        rod(0.7, 0.05, glass('#bff5ea', 0.0, 1.1, clear=0.72), (0, 0.02, 0), (90, 0, 0), bevel=0)
        rod(0.1, 0.3, m.steel, (0, 0, -1.1), bevel=0.02)
        rod(0.17, 0.95, m.coral, (0, 0, -2.0), bevel=0.06)
    lens.place((0.3, -0.55, 0.2), (-22, -40, 0))


@thing('factory')
def works(m):
    """Saw-tooth roofs, one chimney, and somebody still at work."""
    wall, roof = paint('#6d9cc4', 0.45, coat=0.3), paint('#3b5f86', 0.4, coat=0.4)
    amber = glow_paint('#ffb43a')
    with made() as plant:
        box((2.6, 1.3, 1.0), wall, bevel=0.04)
        for i in range(3):
            x = -1.3 + i * 0.866
            outline = [(x, 1.0), (x + 0.866, 1.0), (x, 1.62)]
            solid(
                'tooth',
                [(px, y, z) for y in (-0.65, 0.65) for px, z in outline],
                [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)],
                roof,
            )
        for i in range(3):
            box((0.44, 0.06, 0.4), amber, (-0.87 + i * 0.866, -0.66, 0.36), bevel=0.02)
        rod(0.24, 2.5, m.coral, (0.95, 0.32, 0), bevel=0.03)
        rod(0.255, 0.26, m.ivory, (0.95, 0.32, 1.98), bevel=0.02)
        box((3.0, 1.7, 0.12), m.graphite, (0, 0, -0.12), bevel=0.04)
    tilted(plant, (0, 0, 24))


@thing('bug')
def beetle(m):
    """The kind that freezes the camera app."""
    shell = paint('#ee5a3a', 0.25, coat=0.9)
    with made() as insect:
        for side in (-1, 1):
            for y, bend in ((0.62, 0.5), (0.0, 0.0), (-0.62, -0.55)):
                leg = [(side * 0.5, y, 0.3), (side * 1.05, y + bend * 0.4, 0.5)]
                wire([*leg, (side * 1.32, y + bend, 0.02)], 0.12, m.graphite, smooth=False)
            wire(
                [(side * 0.2, 1.2, 0.45), (side * 0.34, 1.6, 0.75), (side * 0.62, 1.82, 0.8)],
                0.065,
                m.graphite,
            )
        ball(0.52, m.graphite, (0, 1.0, 0.1), squash=0.75)
        body = ball(0.95, shell, (0, 0, 0.12), squash=0.74)
        body.scale = (0.9, 1.15, 1)
        box((0.07, 1.9, 0.06), m.graphite, (0, -0.1, 1.49), bevel=0.02)
        for x, y, z in (
            (-0.42, 0.3, 1.36),
            (0.42, 0.3, 1.36),
            (-0.44, -0.42, 1.3),
            (0.44, -0.42, 1.3),
        ):
            ball(0.19, m.graphite, (x, y, z - 0.1), squash=0.6)
    # Seen from above, nose up to the left: the way everybody has met one.
    tilted(insect, (52, 0, 24))


def parcel(size, at, turn=0, label=False):
    """A taped carton."""
    w, d, h = size
    with made() as one:
        box(size, paint(CARD, 0.75, wear=0.05), bevel=0.05)
        box((w * 0.2, d + 0.03, h + 0.02), paint(TAPE, 0.5), bevel=0.02)
        if label:
            box(
                (w * 0.3, 0.03, h * 0.3),
                paint('#fff6e4', 0.6),
                (w * 0.3, -d / 2, h * 0.14),
                bevel=0,
            )
    one.place(at, (0, 0, turn))


@thing('carton')
def carton(m):
    parcel((2.0, 1.6, 1.45), (0, 0, 0), 30, label=True)


@thing('stock')
def pallet(m):
    """A pallet of cartons with one gone already."""
    timber = paint('#e6b877', 0.6, wear=0.08)
    with made() as load:
        for x in (-1.15, 0, 1.15):
            box((0.26, 2.3, 0.24), timber, (x, 0, 0), bevel=0.03)
        for i in range(4):
            box((2.6, 0.46, 0.12), timber, (0, -0.92 + i * 0.613, 0.24), bevel=0.02)
        places = [(x, y) for y in (0.56, -0.56) for x in (-0.6, 0.6)]
        for k in range(2):
            for i, (x, y) in enumerate(places):
                if (k, i) != (1, 3):
                    parcel((1.14, 1.06, 0.88), (x, y, 0.37 + k * 0.9))
    tilted(load, (0, 0, 32))


@thing('truck')
def lorry(m):
    with made() as van:
        box((2.0, 1.2, 1.3), m.ivory, (0.45, 0, 0.35), bevel=0.06)
        box((2.02, 1.22, 0.2), m.coral, (0.45, 0, 0.62), bevel=0.02)
        box((0.86, 1.14, 1.0), m.coral, (-1.05, 0, 0.3), bevel=0.14)
        box((0.5, 1.16, 0.42), paint('#2f4a5e', 0.12, coat=1.0), (-1.24, 0, 0.74), bevel=0.06)
        box((2.9, 1.0, 0.2), m.graphite, (0, 0, 0.2), bevel=0.04)
        for x in (-0.95, 0.35, 1.05):
            rod(0.33, 1.3, paint('#26262a', 0.5), (x, 0.65, 0.3), (90, 0, 0), bevel=0.05)
            rod(0.15, 1.34, m.steel, (x, 0.67, 0.3), (90, 0, 0), bevel=0.02)
        for y in (-0.36, 0.36):
            rod(0.1, 0.05, glow_paint('#ffd36a'), (-1.44, y, 0.5), (0, -90, 0), bevel=0.01)
    tilted(van, (0, 0, 28))


@thing('hourglass')
def hourglass(m):
    sand = glow_paint('#e8502a')
    with made() as timer:
        for z in (0, 2.2):
            rod(0.86, 0.22, m.brass, (0, 0, z), bevel=0.06, steps=96)
        for i in range(3):
            a = math.radians(30 + i * 120)
            rod(0.07, 2.0, m.brass, (0.72 * math.cos(a), 0.72 * math.sin(a), 0.2))
        waist = [(0.6, 0.22), (0.62, 0.5), (0.5, 0.85), (0.1, 1.18), (0.1, 1.24)]
        bulb = [*waist, (0.5, 1.57), (0.62, 1.92), (0.6, 2.2)]
        lathe(bulb, glass('#e4f6f4', 0.0, 1.12, clear=0.8), steps=96)
        lathe([(0, 0.24), (0.56, 0.24), (0.56, 0.46), (0.3, 0.72), (0, 0.86)], sand, steps=64)
        lathe([(0, 1.24), (0.05, 1.24), (0.44, 1.58), (0.47, 1.7), (0, 1.66)], sand, steps=64)
        rod(0.035, 0.6, sand, (0, 0, 0.7), bevel=0)
    tilted(timer, (0, 14, 0))


@thing('calendar')
def month(m):
    """A page of days with one of them marked."""
    blue = paint('#3a7fd6', 0.35, coat=0.5)
    with made() as page:
        plate(rounded(2.1, 2.1, 0.2), 0.3, m.ivory, bevel=0.05)
        plate(rounded(2.1, 0.62, 0.18, (0, 0.76)), 0.34, blue, at=(0, -0.02, 0), bevel=0.05)
        for x in (-0.55, 0.55):
            rod(0.1, 0.56, m.steel, (x, -0.2, 0.84), bevel=0.05)
        for i in range(4):
            for k in range(3):
                day = (-0.69 + i * 0.46, 0.2 - k * 0.42)
                if (i, k) == (2, 1):
                    plate(circle(0.27, day), 0.14, m.coral, at=(0, -0.17, 0), bevel=0.03)
                else:
                    plate(
                        rounded(0.27, 0.24, 0.05, day),
                        0.05,
                        paint('#b3a58c', 0.6),
                        at=(0, -0.16, 0),
                        bevel=0.01,
                    )
    tilted(page, (-20, 0, 20))


@thing('tick')
def tick(m):
    green = paint('#12a45c', 0.4, coat=0.5)
    outline = [
        (-1.15, 0.0),
        (-0.72, 0.42),
        (-0.28, -0.02),
        (0.82, 1.1),
        (1.24, 0.68),
        (-0.28, -0.88),
    ]
    with made() as mark:
        plate(outline, 0.5, green, bevel=0.12)
    tilted(mark, (-16, 0, 20))
