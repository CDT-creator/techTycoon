"""Small pictures of the world a phone goes out to: shops, buyers, critics, news and money."""

import math

from kit import ball, box, lathe, made, paint, plate, ring, rod, rounded, solid, wire
from objects import glow_paint, thing, tilted


@thing('shop')
def shop_front(m):
    """A small shop with its awning out and its lights on."""
    leaf = paint('#3fa65a', 0.4, coat=0.4)
    with made() as house:
        box((2.3, 1.3, 1.9), m.ivory, bevel=0.05)
        box((2.5, 1.5, 0.2), leaf, (0, 0, 1.9), bevel=0.05)
        box((1.2, 0.08, 0.78), glow_paint('#ffd27a'), (-0.4, -0.65, 0.36), bevel=0.03)
        box((0.52, 0.08, 1.14), m.graphite, (0.74, -0.65, 0.06), bevel=0.03)
        ball(0.05, m.brass, (0.56, -0.71, 0.58))
        for i in range(6):
            x = -1.0 + i * 0.4
            stripe = m.coral if i % 2 == 0 else m.ivory
            points = [
                (-0.2, -0.62, 1.72),
                (0.2, -0.62, 1.72),
                (0.2, -1.24, 1.32),
                (-0.2, -1.24, 1.32),
            ]
            low = [(0.2, -1.24, 1.12), (0, -1.24, 1.02), (-0.2, -1.24, 1.12)]
            slope = solid(
                'awning', [*points, *low], [(3, 2, 1, 0), (6, 5, 4, 2, 3)], stripe, (x, 0, 0)
            )
            slope.modifiers.new('thick', 'SOLIDIFY').thickness = 0.06
    tilted(house, (0, 0, 24))


@thing('campaign')
def megaphone(m):
    with made() as horn:
        bell = [(0.3, 0), (0.34, 0.5), (0.52, 1.0), (1.02, 1.62), (1.08, 1.62), (1.08, 1.72)]
        lathe([*bell, (0.96, 1.72), (0.44, 1.0), (0.2, 0.5)], m.coral, steps=96)
        ring(1.04, 0.09, m.ivory, (0, 0, 1.68))
        rod(0.4, 0.62, m.ivory, (0, 0, -0.55), bevel=0.1)
        rod(0.24, 0.12, m.graphite, (0, 0, -0.68), bevel=0.03)
        box((0.24, 0.9, 0.3), m.graphite, (0, -0.72, -0.4), bevel=0.09)
        lathe([(0, 0.5), (0.18, 0.52), (0.4, 1.02), (0, 1.1)], paint('#7a2a1c', 0.6))
    horn.place((0, 0, 0), (0, 68, 0))
    for turn, long in ((-14, 0.4), (14, 0.52), (42, 0.4)):
        a = math.radians(turn)
        at = (1.98 * math.cos(a), -0.1, 0.62 + 1.98 * math.sin(a))
        with made() as dash:
            box((long, 0.16, 0.16), m.brass, (long / 2, 0, -0.08), bevel=0.06)
        dash.place(at, (0, -turn, 0))


@thing('forecast')
def folded_chart(m):
    """A chart on a folded sheet: what was sold, and the fan of what may come."""
    pale, line = paint('#d9e8f5', 0.55), paint('#e8502e', 0.35, coat=0.3)
    points = [(0, 0.5), (0.8, 0.8), (1.6, 1.0), (2.4, 1.72)]
    wide, high = 0.8, 2.1
    step, drop = wide * math.cos(math.radians(34)), wide * math.sin(math.radians(34))
    with made() as chart:
        for i in range(3):
            turn = 34 if i % 2 == 0 else -34
            with made() as leaf:
                box((wide, 0.09, high), pale if i % 2 else m.ivory, (wide / 2, 0, 0), bevel=0.02)
                for z in (0.42, 0.84, 1.26, 1.68):
                    box(
                        (wide * 0.86, 0.02, 0.035),
                        paint('#9db0c0', 0.6),
                        (wide / 2, -0.05, z),
                        bevel=0,
                    )
                (_, z0), (_, z1) = points[i], points[i + 1]
                if i == 2:
                    fan = [(0, z0), (wide, z1 + 0.28), (wide, z1 - 0.62)]
                    plate(fan, 0.05, paint('#f6b9a4', 0.6), at=(0, -0.07, 0), bevel=0.005)
            leaf.place((-1.0 + i * step, drop if i % 2 else 0, 0), (0, 0, turn))
        # One line over all three leaves, bent where they are folded.
        folds = [
            (-1.0 + i * step, (drop if i % 2 else 0) - 0.13, z) for i, (_, z) in enumerate(points)
        ]
        wire(folds, 0.075, line, smooth=False)
    tilted(chart, (0, 0, -14))


@thing('fans')
def three_people(m):
    """Three who queued."""

    def person(x, y, colour, size):
        coat = paint(colour, 0.4, coat=0.4)
        body = [(0, 0), (0.56, 0), (0.58, 0.12), (0.5, 0.78), (0.3, 1.06), (0, 1.14)]
        with made() as one:
            lathe(body, coat, steps=64)
            ball(0.4, m.ivory, (0, 0, 1.06))
        one.place((x, y, 0), (0, 0, 0), size)

    person(-0.78, 0.5, '#17a89c', 1.0)
    person(0.78, 0.5, '#f2b632', 1.0)
    person(0, -0.35, '#ee5a3a', 1.12)


@thing('review')
def magazine(m):
    """A glossy magazine with a phone on its cover and stars under it."""
    plum = paint('#7b46c2', 0.25, coat=0.8)
    with made() as issue:
        plate(rounded(1.8, 2.4, 0.06), 0.1, plum, at=(0.03, 0.14, -0.03), bevel=0.02)
        plate(rounded(1.72, 2.32, 0.03), 0.2, paint('#fff6e6', 0.6), at=(0.03, 0.03, 0), bevel=0.01)
        plate(rounded(1.8, 2.4, 0.06), 0.06, plum, at=(0, -0.1, 0), bevel=0.02)
        box((1.42, 0.05, 0.3), m.ivory, (0, -0.13, 0.74), bevel=0.01)
        plate(rounded(0.6, 1.02, 0.12, (0, 0.06)), 0.1, m.graphite, at=(0, -0.16, 0), bevel=0.03)
        plate(
            rounded(0.5, 0.84, 0.05, (0, 0.06)),
            0.04,
            glow_paint('#8fe0d2'),
            at=(0, -0.22, 0),
            bevel=0.005,
        )
        for i in range(4):
            star = star_shape(0.2, 0.09, (-0.57 + i * 0.38, -0.82))
            plate(star, 0.08, glow_paint('#ffc53a'), at=(0, -0.15, 0), bevel=0.01)
    tilted(issue, (-22, 0, 20))


def star_shape(outer, inner, at=(0, 0)):
    """The outline of a five-pointed star."""
    points = []
    for i in range(10):
        r, a = (outer, inner)[i % 2], math.radians(90 + i * 36)
        points.append((at[0] + r * math.cos(a), at[1] + r * math.sin(a)))
    return points


@thing('star')
def star(m):
    gold = paint('#f5ae0c', 0.45, coat=0.3)
    with made() as one:
        plate(star_shape(1.25, 0.62), 0.5, gold, bevel=0.14)
    tilted(one, (-16, 0, 18))


@thing('news')
def newspaper(m):
    """A folded newspaper: one long word in black, and a picture nobody approved."""
    sheet, grey = paint('#e9e4d8', 0.75), paint('#8c8a86', 0.7)
    with made() as paper:
        for i in range(3):
            box(
                (2.3, 2.3, 0.12),
                sheet,
                (0.05 * (i % 2), 0.05 * i, i * 0.13),
                (0, 0, 3 - i * 3),
                bevel=0.05,
            )
        rod(0.2, 2.3, sheet, (-1.15, -1.1, 0.2), (0, 90, 0), bevel=0.02)
        top = 0.39
        box((1.98, 0.36, 0.03), m.ink, (0, 0.86, top), (0, 0, -3), bevel=0.01)
        box((0.98, 1.16, 0.03), paint('#3b78ae', 0.5), (-0.52, -0.1, top), (0, 0, -3), bevel=0.01)
        for i in range(4):
            box((0.86, 0.13, 0.03), grey, (0.56, 0.3 - i * 0.29, top), (0, 0, -3), bevel=0.01)
    tilted(paper, (34, 0, 22))


@thing('cash')
def banknotes(m):
    """Notes in bundles, each with its paper band."""
    note, rim = paint('#43b077', 0.5), paint('#d6efd8', 0.6)

    def bundle(at, turn):
        with made() as one:
            box((2.2, 1.1, 0.42), rim, bevel=0.03)
            box((2.16, 1.06, 0.03), note, (0, 0, 0.42), bevel=0.01)
            for i in range(3):
                box((2.23, 1.13, 0.045), note, (0, 0, 0.06 + i * 0.13), bevel=0)
            box((0.5, 1.16, 0.48), m.ivory, bevel=0.02)
            rod(0.17, 0.03, m.brass, (0, 0, 0.47), bevel=0.01)
            for x in (-0.72, 0.72):
                rod(0.24, 0.02, rim, (x, 0, 0.445), bevel=0)
        one.place(at, (0, 0, turn))

    bundle((-0.1, 0.25, 0), 14)
    bundle((0.05, 0.1, 0.5), 30)
    bundle((0, 0.15, 1.0), 20)
