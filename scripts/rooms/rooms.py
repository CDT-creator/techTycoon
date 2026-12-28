"""The rooms of the lab. Each function dresses one set in front of a camera from kit.py.

The phone stands in front of the picture at 36% of its width, so every room keeps a calm pool of
light there and puts its props to the left, low, or in the gap at 47 to 57%. The right side is
dark on purpose: the controls lie on it.
"""

import math
import random
from collections.abc import Callable
from dataclasses import dataclass

from mathutils import Vector

from kit import (
    Nodes,
    area,
    ball,
    box,
    brushed,
    coil,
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
    sheet,
    solid,
    spot,
    wire,
    wood,
)

PHONE = 0.36


@dataclass
class Room:
    build: Callable
    # Tints the shadows, and how strongly.
    ambient: str
    fill: float
    exposure: float
    size: tuple
    dark_side: bool
    # Runs on to the right edge, with no shadow darker than the panel, so that words lie on it too.
    lift: bool
    camera: dict


ROOMS = {}


def room(
    name,
    ambient,
    fill=0.12,
    exposure=0.0,
    size=(1600, 740),
    dark_side=True,
    lift=False,
    **camera,
):
    """Puts a set on the list of rooms."""

    def add(build):
        ROOMS[name] = Room(build, ambient, fill, exposure, size, dark_side, lift, camera)
        return build

    return add


def stage(cam, wall, bench, wall_y=7.0, edge_y=4.0):
    """A wall and a bench top that runs towards the camera."""
    sheet([(-30, wall_y, -6), (30, wall_y, -6), (30, wall_y, 14), (-30, wall_y, 14)], wall)
    box((60, edge_y + 14, 0.5), bench, (0, (edge_y - 14) / 2, -0.5), bevel=0.06)


def anglepoise(metal, shade, bulb, reach=(1.9, 1.9), lean=(28, 62), tip=125):
    """A desk lamp with two arms and springs, base at the origin, reaching to the right."""
    lathe([(0, 0), (0.85, 0), (0.85, 0.12), (0.3, 0.2), (0.12, 0.42), (0, 0.42)], metal, bevel=0.03)
    knee = Vector(
        (
            -math.sin(math.radians(lean[0])) * reach[0],
            0,
            0.4 + math.cos(math.radians(lean[0])) * reach[0],
        )
    )
    neck = (
        knee
        + Vector((math.sin(math.radians(lean[1])), 0, math.cos(math.radians(lean[1])))) * reach[1]
    )
    for side in (-0.09, 0.09):
        wire([(0, side, 0.4), (knee.x, side, knee.z)], 0.045, metal, smooth=False)
        wire([(knee.x, side, knee.z), (neck.x, side, neck.z)], 0.045, metal, smooth=False)
    for p in (Vector((0, 0, 0.4)), knee, neck):
        rod(0.13, 0.34, metal, (p.x, 0.17, p.z), (90, 0, 0))
    with made() as head:
        lathe(
            [
                (0.16, 0),
                (0.24, 0.1),
                (0.28, 0.45),
                (0.42, 0.62),
                (0.78, 1.18),
                (0.74, 1.18),
                (0.38, 0.62),
                (0.2, 0.4),
            ],
            shade,
            bevel=0.01,
        )
        ball(0.27, bulb, (0, 0, 0.62))
    head.place(neck, (0, tip, 0))
    return neck


@room('drawing', '#2f7d5c', 0.12, 0.2)
def drawing(cam):
    """Bottle green. A tilted drawing board under a desk lamp, rolled plans, a cutting mat."""
    stage(
        cam,
        paint('#1c4a38', 0.8, wear=0.3, scale=0.5, bump=0.1),
        wood('#12241b', '#28473a', rough=0.35),
    )
    brass, steel = brushed('#c79a55', 0.25), brushed('#9fb0a8', 0.3)
    paper, kraft = paint('#86b394', 0.8, wear=0.06), paint('#a5854f', 0.75, wear=0.1)
    ink = paint('#123a2c', 0.7)

    # The board: a frame, its green cover, and a pinned sheet with a plan drawn on it.
    with made() as board:
        box((7.6, 0.24, 4.9), wood('#4a3018', '#8a6236'), (0, 0.16, 0), bevel=0.05)
        box((7.3, 0.1, 4.6), paint('#1f6a4e', 0.55, wear=0.15), (0, 0, 0.15))
        box((5.6, 0.03, 3.4), paint('#6fa585', 0.8, wear=0.08), (-0.1, -0.07, 0.8), bevel=0.004)
        for r in (0.35, 0.62, 0.95):
            ring(r, 0.024, ink, (-1.85, -0.1, 2.75), (90, 0, 0))
        for x, z, wide, tall in (
            (-1.85, 1.6, 0.024, 2.4),
            (-0.1, 2.75, 5.2, 0.024),
            (2.1, 1.5, 0.024, 2.2),
        ):
            box((wide, 0.01, tall), ink, (x, -0.1, z), bevel=0)
        for z in (1.9, 2.3, 3.3, 3.6):
            box((0.7, 0.01, 0.03), ink, (2.1, -0.1, z), bevel=0)
        plate(
            [(0, 0), (1.5, 0), (0, 1.9)],
            0.06,
            glass('#ffb35c'),
            [[(0.25, 0.25), (0.95, 0.25), (0.25, 1.1)]],
            (1.35, -0.2, 1.56),
            bevel=0.01,
        )
        box((7.3, 0.12, 0.24), brass, (0, -0.16, 1.3))
        box((0.24, 0.12, 4.4), steel, (2.75, -0.2, 0.25))
    board.place((cam.x(0.36, 3.3), 3.4, 0.3), (-20, 0, 9))

    # Rolled plans in a bin at the far left, and two lying in the gap.
    with made() as plans:
        pipe(0.75, 0.7, 1.7, paint('#0f2a20', 0.4, coat=0.4))
        for i, (x, y, tall, lean) in enumerate(
            [
                (-0.35, 0.1, 3.4, -7),
                (0.05, 0.25, 3.9, -2),
                (0.4, -0.05, 3.0, 8),
                (-0.05, -0.35, 2.7, 3),
            ]
        ):
            pipe(0.24, 0.17, tall, kraft if i == 1 else paper, (x, y, 0.1), (0, lean, 0))
    plans.place((cam.x(0.02, 1.0), 1.0, 0))
    pipe(0.26, 0.16, 5.0, paper, (cam.x(0.475, 0.8), 0.8, 0.26), (0, 90, 14))
    pipe(0.24, 0.17, 4.2, kraft, (cam.x(0.485, 0.1), 0.1, 0.24), (0, 90, 5))

    # A cutting mat with a steel rule, and a pot of pencils.
    box((3.6, 2.2, 0.06), paint('#2a8a66', 0.6), (cam.x(0.2, -0.8), -0.6, 0), (0, 0, 8))
    box((3.2, 0.3, 0.05), steel, (cam.x(0.2, -0.8), -0.4, 0.07), (0, 0, 4))
    pot = cam.x(0.235, 0.4)
    pipe(0.38, 0.33, 0.9, brass, (pot, 0.4, 0))
    for i, colour in enumerate(['#d9a441', '#c4532d', '#e4dcc4', '#2f7d5d']):
        rod(
            0.05,
            1.6,
            paint(colour, 0.4),
            (pot - 0.18 + i * 0.12, 0.4, 0.1),
            (6 - i * 3, -12 + i * 8, 0),
        )

    with made() as lamp:
        anglepoise(
            brass, paint('#d9c89a', 0.35, coat=0.6), glow('#ffd9a0', 30), (2.2, 1.9), (30, 48), 128
        )
    lamp.place((cam.x(0.095, 1.6), 1.6, 0), (0, 0, 6))

    spot(
        (cam.x(0.2, 1), -0.2, 5.4), (cam.x(PHONE, 4), 4, 2.2), 62, 520, '#ffe2b8', edge=1, size=0.5
    )
    area((-9, -6, 7), (-3, 2, 1), 3, 170, '#cfeadb')


@room('materials', '#a03a28', 0.08, 0.1)
def materials(cam):
    """Clay red with low side light. Slabs of metal, wood, leather and glass stand in a rack."""
    stage(
        cam,
        paint('#8f3a2e', 0.9, wear=0.25, scale=0.7, bump=0.5),
        wood('#3a140b', '#6d2c19', rough=0.4),
    )
    oak = wood('#7a4e26', '#cf9a58', (7, 7, 0.5))
    walnut = wood('#2c150b', '#74421f', (7, 7, 0.5))
    steel, copper = brushed('#d6d2cc', 0.3, (1, 40, 40)), brushed('#e08a58', 0.26, (1, 40, 40))
    leathers = [paint(c, 0.5, bump=0.6, scale=4) for c in ('#a5502a', '#5b2414', '#d09a66')]

    # Planks and metal sheets lean on the wall, so each shows its face to the light.
    box((1.0, 0.24, 7.0), walnut, (cam.x(0.0, 4.4), 4.6, 0), (-12, 2, -14), bevel=0.03)
    box((1.0, 0.24, 6.4), oak, (cam.x(0.075, 4.4), 4.5, 0), (-12, -2, -14), bevel=0.03)
    box((2.5, 0.07, 3.6), steel, (cam.x(0.215, 4.4), 4.7, 0), (-10, 0, 16), bevel=0.02)
    box((1.9, 0.07, 2.6), copper, (cam.x(0.165, 4.4), 3.9, 0), (-15, 0, -14), bevel=0.02)

    # Leather in rolls, and a pile of glass whose edges hold the light.
    def roll(x, y, z, r, stuff):
        turns = [(0.06 + (r - 0.06) * t / 60, t / 60 * 5 * 2 * math.pi) for t in range(61)]
        spiral = [(d * math.cos(a), 0, d * math.sin(a)) for d, a in turns]
        with made() as one:
            wound = solid(
                'roll',
                [(px, y0, pz) for y0 in (0, 2.4) for px, _, pz in spiral],
                [(i, i + 1, i + 62, i + 61) for i in range(60)],
                stuff,
            )
            wound.modifiers.new('thick', 'SOLIDIFY').thickness = 0.07
        one.place((x, y, z + r), (0, 0, 28))

    left = cam.x(0.045, 0.9)
    roll(left - 0.75, 0.7, 0, 0.5, leathers[1])
    roll(left + 0.3, 0.7, 0, 0.5, leathers[0])
    roll(left - 0.2, 0.7, 0.84, 0.48, leathers[2])
    for i in range(6):
        box(
            (1.7, 1.2, 0.1),
            glass('#c4ecd8'),
            (cam.x(0.2, 0.4), 0.6, i * 0.13),
            (0, 0, 12 + i * 3),
            bevel=0.01,
        )

    # Turned bars of metal in the gap, on a block of stone.
    x = cam.x(0.52, 1.6)
    box(
        (2.5, 1.7, 0.5),
        paint('#8a6a5c', 0.6, wear=0.4, scale=3),
        (x, 1.7, 0),
        (0, 0, -8),
        bevel=0.04,
    )
    turned = (40, 40, 1)
    for dx, y, r, tall, colour in (
        (-0.72, 1.4, 0.36, 1.5, '#e0a35e'),
        (0.05, 1.8, 0.42, 2.2, '#d9d6d2'),
        (0.8, 1.4, 0.34, 1.05, '#d9794a'),
    ):
        rod(r, tall, brushed(colour, 0.24, turned), (x + dx, y, 0.5), bevel=0.05)
    for i, stuff in enumerate((leathers[0], oak, leathers[1], leathers[2])):
        box(
            (0.8, 1.7, 0.07),
            stuff,
            (cam.x(0.13, -1.2), -1.2, 0.03 * i),
            (0, 0, 40 - i * 22),
            bevel=0.02,
        )

    # Late sun through a window frame out of the picture, raking along the wall.
    sun = (-10, -3.5, 8.6)
    spot(sun, (cam.x(0.38, 7), 7, 1.7), 36, 8500, '#ffe0c4', edge=0.2, size=0.12)
    for bar in (-0.42, 0.42):
        frame = box((0.1, 0.1, 6), paint('#000000'), (-8.1 + bar * 0.7, -1.2 - bar, 4.5), bevel=0)
        frame.visible_camera = False
    area((-6.5, -7, 5), (-3, 2, 1), 1.8, 330, '#ffe2cc')


@room('display', '#5b6a72', 0.05, 0.1)
def display(cam):
    """Graphite. A darkroom lit only by screens and test patterns, cool on the left, warm beyond."""
    stage(cam, paint('#2b2f33', 0.8, wear=0.2, scale=0.6), paint('#1d2023', 0.22, coat=0.3))
    shell = paint('#15171a', 0.4)

    def panel(u, y, z, wide, tall, turn, cells):
        """A screen on a stand; `cells` are (x, z, width, height, colour, power) in fractions."""
        with made() as screen:
            box((wide + 0.24, 0.2, tall + 0.24), shell, (0, 0.12, -0.12), bevel=0.05)
            box((wide, 0.02, tall), paint('#0c0e10', 0.15), (0, 0, 0), bevel=0)
            for cx, cz, w, h, colour, power in cells:
                spot_at = ((cx + w / 2 - 0.5) * wide, -0.02, cz * tall)
                box((w * wide, 0.01, h * tall), glow(colour, power), spot_at, bevel=0)
            box((0.3, 0.2, z), shell, (0, 0.2, -z), bevel=0.02)
        screen.place((cam.x(u, y), y, z), (0, 0, turn))

    bars = ['#b9b8ae', '#a8893a', '#3f8d8c', '#4c7a4a', '#8a4a66', '#8f4030', '#33465f']
    greys = ['#17191b', '#303336', '#4a4e52', '#686d71', '#888d92', '#aab0b4', '#cfd4d7']
    panel(
        0.075,
        1.4,
        1.7,
        3.0,
        2.0,
        24,
        [(i / 7, 0.28, 1 / 7, 0.72, c, 0.65) for i, c in enumerate(bars)]
        + [(i / 7, 0, 1 / 7, 0.24, c, 0.7) for i, c in enumerate(greys)],
    )
    panel(0.205, 2.6, 0.55, 1.7, 1.25, 12, [(0.06, 0.08, 0.88, 0.84, '#ff9a48', 0.9)])
    grid = [(i / 8 + 0.01, 0, 0.012, 1, '#bfe6ea', 1.1) for i in range(8)]
    grid += [(0, i / 5 + 0.01, 1, 0.016, '#bfe6ea', 1.1) for i in range(5)]
    panel(0.03, 0.2, 0.5, 1.5, 1.1, 30, grid)

    # One large panel far behind the phone, turned low: this is the pool of light.
    far = 6.2
    wall_panel = glow_fade([(0, '#4fa6b4'), (1, '#ee8a3c')], 0.36, axis=0)
    box((7.0, 0.1, 4.0), shell, (cam.x(0.37, far), far + 0.1, 0.55), bevel=0.05)
    box((6.7, 0.02, 3.7), wall_panel, (cam.x(0.37, far), far, 0.7), bevel=0)
    for r in (0.8, 1.5):
        ring(r, 0.03, paint('#101214', 0.4), (cam.x(0.37, far), far - 0.05, 2.55), (90, 0, 0))
    for i in range(1, 8):
        box(
            (0.03, 0.02, 3.7), shell, (cam.x(0.37, far) - 3.35 + i * 0.84, far - 0.03, 0.7), bevel=0
        )
    panel(0.545, 1.8, 0.45, 1.5, 0.95, -26, [(0, i / 4, 1, 0.12, '#ffae66', 0.8) for i in range(4)])
    area((-7, -4, 5), (-3, 2, 1), 4, 40, '#cfe6ea')


@room('optics', '#7a2f72', 0.14, 0.45)
def optics(cam):
    """Plum. A lens bench: glass elements in holders catch the points of a star chart."""
    stage(
        cam, paint('#5a2255', 0.7, wear=0.25, scale=0.5), paint('#2a1228', 0.3, metal=0.4, wear=0.2)
    )
    steel, brass = brushed('#c9bcc6', 0.22), brushed('#d8a765', 0.22)
    black = paint('#1a0f19', 0.35, coat=0.4)
    clear = glass('#f6ecf4', ior=1.52)

    def element(u, y, r, high, turn, metal, glass_too=True):
        """A lens in a ring on a post, on a carriage that slides along the rail."""
        with made() as holder:
            box((0.7, 0.8, 0.34), black, (0, 0, 0.3), bevel=0.05)
            rod(0.09, high - r - 0.5, steel, (0, 0, 0.6))
            ring(r, 0.1, metal, (0, 0, high), (90, 0, 0))
            if glass_too:
                arc = [
                    (
                        r * math.sin(i / 12 * math.pi / 2),
                        0.26 * r * (1 - math.cos(i / 12 * math.pi / 2)),
                    )
                    for i in range(13)
                ]
                dome = [(a, 0.26 * r - b) for a, b in arc]
                lens = lathe(
                    [(a, -b) for a, b in dome[:-1]] + [(a, b) for a, b in reversed(dome)], clear
                )
                lens.rotation_euler = (math.radians(90), 0, 0)
                lens.location = (0, 0, high)
        holder.place((cam.x(u, y), y, 0), (0, 0, turn))

    for z, y in ((0.16, 1.1), (0.16, 1.7)):
        box((26, 0.22, 0.2), steel, (0, y, z), bevel=0.03)
    element(0.045, 1.4, 1.05, 2.3, 28, brass)
    element(0.155, 1.4, 0.75, 2.0, 24, steel)
    element(0.232, 1.4, 0.5, 1.9, 20, brass)
    element(0.505, 1.4, 0.62, 1.8, -18, steel)

    # The star chart: small lamps on the wall in rings, as used to judge a lens.
    middle = Vector((cam.x(PHONE, 6.6), 6.6, 2.0))
    for turn, (r, count) in enumerate([(2.6, 8), (3.9, 12), (5.3, 15), (6.7, 19)]):
        for i in range(count):
            a = 2 * math.pi * (i + 0.5 * (turn % 2)) / count + 0.2
            x, z = middle.x + r * math.cos(a), middle.z + r * 0.72 * math.sin(a)
            if z > 0.3 and x < cam.x(0.565, 6.6):
                tint = random.choice(['#ffd9b0', '#ffc48a', '#ffb9d8'])
                ball(0.03, glow(tint, random.choice([25, 60, 110, 170])), (x, 6.6, z), steps=24)

    # Loose elements low at the front.
    for u, y, r in ((0.11, -0.6, 0.55), (0.19, -1.0, 0.36), (0.5, -0.5, 0.42)):
        ball(r, clear, (cam.x(u, y), y, 0), squash=0.42)
        ring(r * 1.02, 0.05, brass, (cam.x(u, y), y, r * 0.42))
    spot((-6, 0, 6.5), (cam.x(PHONE, 7), 7, 2.1), 46, 900, '#ffd9ea', edge=1, size=0.6)
    area((-8, -5, 5), (-3, 1, 1.2), 1.4, 260, '#ffe2cf')


@room('core', '#a8691c', 0.08, 0.05)
def core(cam):
    """Amber. A clean room under safe light: a microscope, wafer discs, racks into the distance."""
    floor = paint('#6e4412', 0.18, coat=0.5)
    wall = paint('#b87a24', 0.5)
    frame, dark = brushed('#d9b27a', 0.3), paint('#2a1a08', 0.35, coat=0.4)
    # The room itself, one point perspective, seen over the bench.
    here = cam.x(PHONE, 30)
    sheet([(-40, 30, -8), (40, 30, -8), (40, 30, 20), (-40, 30, 20)], wall)
    sheet([(-40, -12, -3.4), (40, -12, -3.4), (40, 30, -3.4), (-40, 30, -3.4)], floor)
    box(
        (9.5, 0.3, 7.4),
        glow_fade([(0, '#d9822a'), (1, '#ffb452')], 0.8),
        (here, 29.8, -3.4),
        bevel=0.05,
    )
    for x in (-4.75, -1.6, 1.6, 4.75):
        box((0.3, 0.4, 7.4), frame, (here + x, 29.6, -3.4), bevel=0.05)
    for y in range(6, 30, 5):
        for x in (-4.6, 0.6):
            box(
                (3.4, 3.0, 0.1),
                glow('#ffb347', 4),
                (here * (y + 11) / 41 + x + 1.2, y, 6.9),
                bevel=0.02,
            )
    # Racks of boxes on the left, stepping back towards the light.
    for n, y in enumerate((13, 18, 23)):
        x = here * (y + 11) / 41 - 8.2
        for z in (-3.4, -1.4, 0.6, 2.6, 4.6):
            box((3.0, 4.0, 0.12), frame, (x, y, z), bevel=0.02)
            for k in range(4):
                if (n + k + int(z)) % 4 and z < 4:
                    box(
                        (0.62, 2.6, 1.2),
                        (dark, wall)[(k + n) % 2],
                        (x - 1.1 + k * 0.72, y, z + 0.12),
                        bevel=0.05,
                    )
                    ball(
                        0.05, glow('#ffcf7a', 60), (x - 1.1 + k * 0.72, y - 1.36, z + 0.5), steps=12
                    )
        for dx in (-1.5, 1.5):
            box((0.12, 0.12, 9), frame, (x + dx, y - 2, -3.4), bevel=0.02)
    box((60, 18, 0.5), paint('#3a2409', 0.2, coat=0.4), (0, -6.5, -0.5), bevel=0.06)

    # The microscope.
    ivory = paint('#e6cf9c', 0.3, coat=0.5)
    with made() as scope:
        box((1.7, 1.5, 0.3), dark, bevel=0.1)
        box((0.5, 0.45, 2.9), ivory, (0.75, 0, 0.2), bevel=0.14)
        box((1.5, 1.2, 0.14), dark, (-0.1, 0, 1.15), bevel=0.03)
        rod(0.28, 0.12, glow('#fff0cf', 14), (-0.2, 0, 1.29))
        box((1.5, 0.5, 0.55), ivory, (0.15, 0, 2.75), bevel=0.14)
        for turn in (-24, 0, 24):
            rod(0.13, 0.62, frame, (-0.2, 0, 2.72), (180, turn, 0))
        pipe(0.24, 0.17, 1.3, dark, (-0.15, -0.16, 3.1), (0, -38, 0))
        pipe(0.24, 0.17, 1.3, dark, (-0.15, 0.36, 3.1), (0, -38, 0))
        for z in (0.75, 1.0):
            rod(0.3, 1.1, frame, (0.75, 0.55, z), (90, 0, 0))
    scope.place((cam.x(0.15, 1.2), 1.2, 0), (0, 0, 14), 0.88)

    # Wafers: a rack of them in the gap and one lying in front, with a rainbow sheen.
    sheen = Nodes('wafer')
    across = sheen.add('SeparateXYZ', {'Vector': sheen.add('TexCoord').outputs['Generated']})
    stops = [(0, '#e8a24a'), (0.4, '#d8b45c'), (0.68, '#8fae84'), (1, '#dd8a62')]
    rainbow = sheen.ramp(across.outputs[0], [(place, linear(c)) for place, c in stops])
    sheen.surface(Base_Color=rainbow, Metallic=1.0, Roughness=0.24, Coat_Weight=0.6)

    def wafer(r, at, turn):
        rod(r, 0.04, sheen.material, at, turn, bevel=0.005, steps=96)

    # They stand nearly edge on, so they read as discs, and reflect a soft box beside the set.
    x = cam.x(0.49, 1.4)
    for i in range(4):
        wafer(0.95, (x + i * 0.5, 1.5 + i * 0.06, 1.15), (90, 0, -48))
    box((2.4, 1.0, 0.36), dark, (x + 0.75, 1.6, 0), (0, 0, 7), bevel=0.05)
    area((x - 8.5, 2.6, 1.6), (x, 1.5, 1.2), 5, 90, '#ffdca4')
    wafer(0.95, (cam.x(0.21, -0.6), -0.6, 0.06), (0, 0, 0))
    rod(1.05, 0.06, dark, (cam.x(0.21, -0.6), -0.6, 0))
    area((-7, -6, 7), (-3, 1, 1), 2.5, 520, '#ffdca0')


@room('power', '#1f8f96', 0.14, 0.2)
def power(cam):
    """Petrol blue-green. Cells in rows, copper coils and bars, one meter glowing."""
    stage(
        cam, paint('#125660', 0.6, wear=0.25, scale=0.5), paint('#0d3036', 0.3, wear=0.3, coat=0.3)
    )
    copper = brushed('#e08a55', 0.2, (3, 3, 30))
    steel = brushed('#a9c0c2', 0.28)
    black = paint('#0a1f23', 0.35, coat=0.5)

    # A tray of cells, copper topped.
    sleeves = [paint(c, 0.32, coat=0.5) for c in ('#1b98a0', '#d8cfae', '#0f5a64')]
    with made() as tray:
        for row in range(3):
            for i in range(5):
                at = (-1.7 + i * 0.85, row * 0.85, 0.12)
                rod(0.38, 2.1, sleeves[(i * 2 + row) % 3], at, bevel=0.05)
                rod(0.385, 0.2, copper, (at[0], at[1], 0.5), bevel=0.02)
                rod(0.17, 0.14, copper, (at[0], at[1], 2.22), bevel=0.03)
        box((4.6, 2.9, 0.4), black, (0, 0.85, 0), bevel=0.06)
        for row in (0, 2):
            box((3.8, 0.24, 0.06), copper, (0, row * 0.85, 2.36), bevel=0.02)
    tray.place((cam.x(0.09, 0.9), 1.1, 0), (0, 0, 14))

    # The meter on a panel above them.
    with made() as meter:
        box((2.3, 0.5, 1.8), black, bevel=0.12)
        box((1.9, 0.04, 1.15), glow('#ffbe6e', 1.1), (0, -0.27, 0.45), bevel=0.02)
        box((0.12, 0.03, 0.95), paint('#1a0a03'), (0, -0.32, 0.5), (0, 30, 0), bevel=0)
        for i in range(7):
            a = math.radians(-54 + i * 18)
            box(
                (0.09, 0.03, 0.2),
                paint('#1a0a03'),
                (math.sin(a) * 0.95, -0.31, 0.45 + math.cos(a) * 0.8),
                (0, math.degrees(a), 0),
                bevel=0,
            )
    meter.place((cam.x(0.155, 4.6), 4.6, 2.35))
    for i in range(3):
        low = cam.x(0.03 + i * 0.05, 6)
        wire(
            [
                (low, 6.2, 5.6),
                (low + 0.3, 5.6, 3.4),
                (low + 1.4, 5, 2.2 + i * 0.2),
                (cam.x(0.15, 4.8), 4.9, 2.6),
            ],
            0.07,
            black,
        )

    # Wound coils: a tall one in the gap, a toroid low at the front.
    x = cam.x(0.525, 1.8)
    rod(0.9, 0.2, black, (x, 1.8, 0))
    rod(0.9, 0.2, black, (x, 1.8, 2.0))
    rod(0.5, 2.0, black, (x, 1.8, 0.1))
    coil(0.66, 1.8, 13, 0.068, copper, (x, 1.8, 0.2))
    coil(0.45, 1.5, 11, 0.06, copper, (cam.x(0.215, -0.5), -0.5, 0.48), (0, 90, 24))
    ring(0.62, 0.26, copper, (cam.x(0.5, -0.4), -0.4, 0.28))
    for z in (3.5, 3.9):
        box((9, 0.12, 0.26), copper, (cam.x(0.42, 6.5), 6.6, z), bevel=0.02)
        for u in (0.24, 0.5):
            rod(0.14, 0.4, steel, (cam.x(u, 6.5), 6.5, z + 0.13), (90, 0, 0))

    spot((-5.5, -1, 7), (cam.x(PHONE, 7), 7, 2.0), 48, 1500, '#dff6f2', edge=1, size=0.6)
    area((-8, -5, 6), (-3, 1, 1), 1.6, 420, '#e4f7f4')


@room('features', '#8a6f20', 0.10, 0.2)
def features(cam):
    """Olive and mustard. A test wall: a lit water tank, speaker cones, a drop rig."""
    stage(
        cam,
        paint('#8a6c17', 0.75, wear=0.25, scale=0.5),
        paint('#2c290e', 0.35, wear=0.2, coat=0.2),
    )
    mustard = paint('#c79a22', 0.45, wear=0.1)
    black, steel = paint('#17160a', 0.4, coat=0.3), brushed('#c9c4a6', 0.25)

    # The tank: glass walls, water with a lit floor, and bubbles on their way up.
    with made() as tank:
        box((2.9, 1.7, 0.25), black, bevel=0.05)
        box((2.6, 1.4, 0.05), glow('#e8f6cf', 1.0), (0, 0, 0.25), bevel=0)
        box((2.7, 1.5, 1.75), glass('#d3f0e6', ior=1.33), (0, 0, 0.32), bevel=0.02)
        # Lit water: a soft glow at the back of the tank, brightest near the lamp in its floor.
        box(
            (2.6, 0.02, 1.7),
            glow_fade([(0, '#a9e0c4'), (1, '#1c6f7a')], 0.5),
            (0, 0.78, 0.34),
            bevel=0,
        )
        for x in (-1.4, 1.4):
            for y in (-0.8, 0.8):
                box((0.09, 0.09, 2.5), steel, (x, y, 0.2), bevel=0.01)
        for z in (2.1, 2.62):
            wire(
                [(-1.4, -0.8, z), (1.4, -0.8, z), (1.4, 0.8, z), (-1.4, 0.8, z)],
                0.045,
                steel,
                smooth=False,
                closed=True,
            )
        for _ in range(26):
            rise = random.random()
            at = (
                0.25 + random.gauss(0, 0.12 + 0.3 * rise),
                random.uniform(-0.75, -0.5),
                0.4 + 1.5 * rise,
            )
            ball(random.uniform(0.02, 0.055), glow('#f2fff0', 2), at, steps=16)
    tank.place((cam.x(0.13, 1.2), 1.2, 0), (0, 0, 10))

    # Speaker cones set in panels on the wall.
    def speaker(u, z, r):
        at = (cam.x(u, 6.4), 6.35, z)
        box((r * 2.5, 0.3, r * 2.5), mustard, (at[0], at[1] + 0.2, z - r * 1.25), bevel=0.06)
        cone = [
            (0, 0.16),
            (r * 0.3, 0.12),
            (r * 0.34, 0.0),
            (r * 0.8, 0.3),
            (r * 0.92, 0.36),
            (r, 0.3),
            (r * 1.1, 0.34),
            (r * 1.1, 0.2),
        ]
        lathe(cone, black, (at[0], at[1] - 0.05, z), (90, 0, 0))
        lathe(
            [(0, r * 0.2), (r * 0.18, r * 0.16), (r * 0.3, 0.06)],
            steel,
            (at[0], at[1] - 0.1, z),
            (90, 0, 0),
        )
        ring(r * 1.1, 0.04, steel, (at[0], at[1] - 0.38, z), (90, 0, 0))

    speaker(0.075, 3.75, 0.78)
    speaker(0.205, 3.6, 1.0)
    speaker(0.53, 3.3, 1.15)

    # The drop rig: two rails and a clamp over a steel plate.
    x = cam.x(0.515, 1.6)
    box((1.9, 1.4, 0.22), steel, (x, 1.6, 0), bevel=0.04)
    for dx in (-0.7, 0.7):
        rod(0.07, 4.4, steel, (x + dx, 1.8, 0.2))
    box((1.8, 0.4, 0.34), mustard, (x, 1.8, 2.5), bevel=0.05)
    box((0.5, 0.3, 0.5), black, (x, 1.7, 2.05), bevel=0.05)
    spot((-3.5, -1, 7), (cam.x(PHONE, 7), 7, 2.0), 50, 2100, '#ffe3a4', edge=1, size=0.6)
    area((-8, -5, 6), (-3, 1, 1), 2, 330, '#fff0c4')


@room('software', '#3d44a0', 0.12, 0.2)
def software(cam):
    """Indigo dusk. A desk by a window, a glowing monitor, the lights of a town far away."""
    wall, frame = paint('#262a5e', 0.7, wear=0.2, scale=0.5), paint('#1a1c42', 0.45)
    stage(cam, wall, wood('#15132c', '#322a4e', rough=0.28, coat=0.3), wall_y=60, edge_y=4)

    # The window, with the sky and the town beyond it.
    glass_y = 7.0
    left, right = cam.x(0.165, glass_y), cam.x(0.585, glass_y)
    box((30, 0.4, 14), wall, (left - 15, glass_y, -5), bevel=0)
    box((30, 0.4, 14), wall, (right + 15, glass_y, -5), bevel=0)
    box((30, 0.4, 5), wall, (0, glass_y, -4.6), bevel=0)
    for u in (0.165, 0.585):
        box((0.26, 0.6, 9), frame, (cam.x(u, glass_y), glass_y - 0.1, 0), bevel=0.03)
    box((right - left, 0.8, 0.2), frame, ((left + right) / 2, glass_y - 0.2, 0.4), bevel=0.03)
    box((0.14, 0.3, 9), frame, (cam.x(0.475, glass_y), glass_y, 0.4), bevel=0.02)
    dusk = [(0, '#ff9a5e'), (0.16, '#e8845f'), (0.3, '#74507f'), (0.5, '#262c74')]
    sky = glow_fade(dusk, 0.6)
    far = 58
    sheet([(-60, far, -1), (60, far, -1), (60, far, 24), (-60, far, 24)], sky)
    dark = paint('#12142f', 0.9)
    for i in range(46):
        wide, tall = random.uniform(1.4, 3.4), random.uniform(1.0, 5.2)
        x, y = cam.x(0.14, 50) + i * 0.72, random.uniform(44, 54)
        box((wide, 2, tall + 5), dark, (x, y, -5), bevel=0)
        for _ in range(random.randint(0, 3)):
            tint = random.choice(['#ffb865', '#ffcf8f', '#ffa24f', '#ffe3bd', '#ff7f55'])
            at = (x + random.uniform(-0.4, 0.4) * wide, 42.5, random.uniform(-1.2, tall - 0.5))
            box((0.12, 0.04, 0.12), glow(tint, random.choice([10, 22, 45])), at, bevel=0)

    # The monitor, with lines of work on it.
    with made() as monitor:
        box((3.4, 0.2, 2.2), paint('#111228', 0.35), (0, 0.12, 1.0), bevel=0.06)
        box((3.2, 0.02, 2.0), glow('#262c6e', 0.55), (0, 0, 1.1), bevel=0)
        for i in range(9):
            indent = (0, 0.3, 0.3, 0.6, 0.6, 0.3, 0, 0.3, 0)[i]
            wide = random.uniform(0.7, 1.9)
            colour = ('#ffd9a8', '#9fe0d2', '#ffa98a', '#e9e6ff')[i % 4]
            box(
                (wide * 0.8, 0.02, 0.07),
                glow(colour, 1.3),
                (-1.4 + indent + wide / 2, -0.03, 2.86 - i * 0.2),
                bevel=0,
            )
        box((0.3, 0.2, 1.0), frame, (0, 0.25, 0.05), bevel=0.03)
        box((1.3, 0.8, 0.08), frame, (0, 0.2, 0), bevel=0.03)
    monitor.place((cam.x(0.105, 2.2), 2.2, 0), (0, 0, 22))
    box(
        (2.6, 0.9, 0.12),
        paint('#2b2d5a', 0.4),
        (cam.x(0.16, -0.2), -0.2, 0),
        (0, 0, 10),
        bevel=0.04,
    )

    # A mug and a plant in the gap, against the sky.
    clay = paint('#c4694a', 0.4, coat=0.3)
    x = cam.x(0.535, 1.5)
    lathe(
        [(0, 0), (0.42, 0), (0.56, 0.85), (0.5, 0.85), (0.38, 0.1)], clay, (x, 1.5, 0), bevel=0.02
    )
    leaf = paint('#2f6a5a', 0.45, coat=0.3)
    for i in range(11):
        a, tall = i * 2.4, random.uniform(1.2, 2.3)
        out = 0.35 + 0.08 * i
        wire(
            [
                (0, 0, 0.6),
                (out * 0.3 * math.cos(a), out * 0.3 * math.sin(a), 0.6 + tall * 0.7),
                (out * math.cos(a), out * math.sin(a), 0.6 + tall),
            ],
            0.035,
            leaf,
            at=(x, 1.5, 0),
        )
        with made() as one:
            plate(
                [(0, 0), (0.17, 0.3), (0.12, 0.62), (0, 0.85), (-0.12, 0.62), (-0.17, 0.3)],
                0.03,
                leaf,
                bevel=0.01,
            )
        one.place(
            (x + out * math.cos(a), 1.5 + out * math.sin(a), 0.4 + tall),
            (30 * math.sin(a), 40 * math.cos(a), 0),
        )
    lathe(
        [(0, 0), (0.36, 0), (0.36, 0.8), (0.31, 0.8), (0.31, 0.1)],
        paint('#e8d9c4', 0.35, coat=0.4),
        (cam.x(0.245, 0.4), 0.4, 0),
        bevel=0.02,
    )
    area((-4, -3, 6), (-2, 2, 0.5), 2.5, 150, '#ffd3b0')
    area((cam.x(0.105, 1.6), 1.2, 2.0), (-1, -3, 0), 2.4, 60, '#c9c4ff')


@room('brand', '#b0305e', 0.12, 0.4)
def brand(cam):
    """Raspberry. A paint shop: pigment jars, hanging cloth, the light of a spray booth."""
    wall = paint('#8a2146', 0.75, wear=0.2, scale=0.5)
    stage(cam, wall, paint('#3a0d20', 0.35, wear=0.3, coat=0.3))
    timber = wood('#3d1420', '#7a3340')
    colours = [
        '#e0325f',
        '#f08a3c',
        '#f3cf5b',
        '#efe1cf',
        '#2f9c8f',
        '#b01c4a',
        '#f2a0ae',
        '#3a4fa0',
        '#d9572f',
        '#7a2a7a',
    ]

    # Pigment jars on two shelves and on the bench.
    clear, cork = glass('#fff4f4'), wood('#8a5a34', '#c99a66', (3, 3, 3))
    pots = [paint(c, 0.85, wear=0.12, scale=5) for c in colours]

    def jar(x, y, z, r, tall, k):
        rod(
            r * 0.93,
            tall * random.uniform(0.55, 0.85),
            pots[k % len(pots)],
            (x, y, z + 0.03),
            bevel=0.03,
        )
        lathe(
            [(0, 0), (r, 0), (r, tall * 0.86), (r * 0.72, tall), (r * 0.72, tall * 1.08)],
            clear,
            (x, y, z),
            bevel=0.02,
        )
        rod(r * 0.7, 0.24, cork, (x, y, z + tall * 1.02), bevel=0.03)

    for row, z in enumerate((1.75, 3.35)):
        box((5.2, 1.0, 0.14), timber, (cam.x(0.09, 3), 3, z - 0.14), bevel=0.02)
        for i in range(6):
            jar(
                cam.x(0.09, 3) - 2.1 + i * 0.84,
                3,
                z,
                0.36,
                random.uniform(0.85, 1.15),
                i * 3 + row * 4,
            )
    for i, (u, y, r, tall) in enumerate(
        [(0.03, 1.2, 0.55, 1.4), (0.115, 0.9, 0.46, 1.0), (0.185, 1.3, 0.4, 0.8)]
    ):
        jar(cam.x(u, y), y, 0, r, tall, (0, 4, 1)[i])

    # The spray booth: a bright box behind the phone, with a filter at its back.
    mid, half = cam.x(PHONE, 7), 2.7
    inside = paint('#e8879c', 0.8)
    for x in (mid - half, mid + half):
        box((0.16, 3, 5.0), inside, (x, 8.4, 0.2), bevel=0.03)
    box((half * 2, 3, 0.16), inside, (mid, 8.4, 5.0), bevel=0.03)
    box((half * 2, 3, 0.16), inside, (mid, 8.4, 0.2), bevel=0.03)
    filter_cloth = paint('#d8607e', 0.9)
    for i in range(9):
        for k in range(8):
            box(
                (0.5, 0.2, 0.5),
                filter_cloth,
                (mid - 2.36 + i * 0.59, 9.8, 0.4 + k * 0.59),
                bevel=0.08,
            )

    # Cloth samples on a rail, and paint tins below them.
    steel = brushed('#d8c4c8', 0.25)
    wire([(cam.x(0.475, 3), 3, 4.2), (cam.x(0.75, 3), 3, 4.2)], 0.06, steel, smooth=False)
    for i, k in enumerate((6, 0, 2, 5)):
        cloth = paint(colours[k], 0.85, sheen=0.4, wear=0.1)
        x = cam.x(0.505, 3) + i * 0.62
        folds = [(-0.27 + j * 0.054, 0.07 * math.sin(j * 1.9 + i)) for j in range(11)]
        verts = [
            (px, py * grow, z)
            for z, grow in ((0, 1.6), (-1.2, 1.2), (-2.3, 0.6))
            for px, py in folds
        ]
        verts = [(px, py, 2.3 + z) for px, py, z in verts]
        faces = [
            (r * 11 + j, r * 11 + j + 1, r * 11 + j + 12, r * 11 + j + 11)
            for r in range(2)
            for j in range(10)
        ]
        hung = solid('cloth', verts, faces, cloth, (x, 3, 1.85 - 0.25 * (i % 2)))
        hung.modifiers.new('thick', 'SOLIDIFY').thickness = 0.03
    x = cam.x(0.515, 0.9)
    lathe(
        [(0, 0), (0.62, 0), (0.62, 1.05), (0.57, 1.05), (0.57, 0.9), (0, 0.9)],
        steel,
        (x, 0.9, 0),
        bevel=0.015,
    )
    rod(0.56, 0.06, paint('#e0325f', 0.12, coat=1.0), (x, 0.9, 0.9), bevel=0.0)
    for dx, drop in ((-0.3, 0.7), (-0.05, 0.42), (0.16, 0.58)):
        ball(
            0.09,
            paint('#e0325f', 0.12, coat=1.0),
            (x + dx, 0.9 - math.sqrt(0.63**2 - dx**2), 1.0 - drop),
        )
        rod(
            0.075,
            drop,
            paint('#e0325f', 0.12, coat=1.0),
            (x + dx, 0.9 - math.sqrt(0.62**2 - dx**2), 1.06 - drop),
        )

    spot((mid - 1.2, 2.2, 6.4), (mid, 9.8, 2.5), 44, 1500, '#ffeeea', edge=1, size=0.6)
    area((mid, 7.0, 4.7), (mid, 9.8, 1.2), 4.6, 45, '#fff0ee', height=0.7)
    area((-8, -5, 6), (-3, 2, 1.4), 1.8, 420, '#ffe3dc')


@room('sheet', '#4c6478', 0.12, 0.2)
def sign_off(cam):
    """Slate and warm paper light. The desk where the design is signed."""
    stage(
        cam,
        paint('#3a4853', 0.75, wear=0.25, scale=0.5),
        wood('#1b1512', '#4a3527', rough=0.3, coat=0.4),
    )
    paper, brass = paint('#e9dfc8', 0.8), brushed('#d3a45c', 0.2)
    slate, leather = paint('#22303a', 0.5), paint('#2b3a44', 0.55, bump=0.4, scale=5)

    # A lamp with a paper shade, lit from inside.
    with made() as lamp:
        lathe(
            [(0, 0), (0.75, 0), (0.75, 0.1), (0.2, 0.24), (0.1, 0.5), (0.1, 2.3), (0, 2.3)],
            brass,
            bevel=0.02,
        )
        shade = lathe(
            [(1.25, 2.0), (0.72, 3.5)], glow_fade([(0, '#ffb054'), (1, '#e8853a')], 1.5), steps=96
        )
        shade.modifiers.new('thick', 'SOLIDIFY').thickness = 0.02
        for r, z in ((1.25, 2.0), (0.72, 3.5)):
            ring(r, 0.03, brass, (0, 0, z))
    lamp.place((cam.x(0.105, 1.8), 1.8, 0))

    # Plans pinned in rows on the wall, behind the phone and in the gap.
    ink = paint('#46586a', 0.8)
    for u, z, w, h in ((0.215, 2.75, 1.7, 2.2), (0.36, 2.55, 2.3, 2.9), (0.505, 2.95, 1.7, 1.9)):
        x = cam.x(u, 6.8)
        box((w, 0.03, h), paint('#b9ad93', 0.85), (x, 6.9, z - h / 2), bevel=0.0)
        for i in range(5):
            box(
                (w * (0.7 if i % 2 else 0.5), 0.01, 0.05),
                ink,
                (x - w * 0.08, 6.86, z - h * 0.32 + i * h * 0.15),
                bevel=0,
            )

    # Papers, a folder and a pen in its stand.
    for i in range(9):
        box(
            (2.3, 3.0, 0.03),
            paper,
            (cam.x(0.2, -0.1), -0.3, i * 0.035),
            (0, 0, 12 + random.uniform(-3, 3)),
            bevel=0,
        )
    x = cam.x(0.2, -0.1)
    rod(
        0.075, 1.9, paint('#10181e', 0.15, coat=1.0), (x - 0.7, -0.9, 0.42), (0, 90, 28), bevel=0.03
    )
    rod(0.08, 0.16, brass, (x + 0.1, -0.47, 0.42), (0, 90, 28))
    for i, stuff in enumerate((leather, slate, paint('#8a4a34', 0.6), leather)):
        box(
            (2.4, 1.7, 0.3),
            stuff,
            (cam.x(0.535, 1.6), 1.6, i * 0.31),
            (0, 0, (4, -6, 2, 9)[i]),
            bevel=0.05,
        )
        box(
            (2.3, 1.6, 0.2),
            paper,
            (cam.x(0.535, 1.6), 1.55, i * 0.31 + 0.05),
            (0, 0, (4, -6, 2, 9)[i]),
            bevel=0.01,
        )
    lathe(
        [
            (0, 0),
            (0.34, 0),
            (0.34, 0.2),
            (0.13, 0.34),
            (0.13, 0.75),
            (0.26, 0.95),
            (0.2, 1.2),
            (0, 1.26),
        ],
        wood('#3a2015', '#7a4a2c'),
        (cam.x(0.505, 1.4), 1.5, 1.24),
        bevel=0.02,
    )
    lathe(
        [(0, 0), (0.5, 0), (0.44, 0.75), (0.4, 0.75), (0.42, 0.12)],
        brass,
        (cam.x(0.245, 1.6), 1.6, 0),
        bevel=0.01,
    )
    for i in range(4):
        rod(
            0.05,
            1.3,
            (brass, slate)[i % 2],
            (cam.x(0.245, 1.6) - 0.15 + i * 0.1, 1.6, 0.1),
            (0, -14 + i * 9, 0),
        )

    spot(
        (cam.x(0.105, 1.8), 1.9, 4.3),
        (cam.x(0.3, 7), 7, 2.4),
        100,
        420,
        '#ffcf96',
        edge=1,
        size=0.5,
    )
    spot(
        (cam.x(0.16, 1.5), 0.6, 4.6), (cam.x(0.2, 0), -0.2, 0), 70, 200, '#ffd8a6', edge=1, size=0.4
    )
    area((-8, -6, 7), (-3, 1, 1), 3, 160, '#c8dcea')


def bicycle(frame, spokes):
    """A plain bicycle seen from its side, front wheel to the right."""
    for x in (-1.15, 1.15):
        ring(0.78, 0.06, frame, (x, 0, 0.84), (90, 0, 0))
        for i in range(6):
            rod(0.012, 1.5, spokes, (x, 0, 0.84), (0, i * 30, 0)).location += Vector(
                (
                    -0.75 * math.sin(math.radians(i * 30)),
                    0,
                    -0.75 * math.cos(math.radians(i * 30)),
                )
            )
    joints = {
        'rear': (-1.15, 0, 0.84),
        'front': (1.15, 0, 0.84),
        'crank': (-0.2, 0, 0.75),
        'seat': (-0.5, 0, 1.75),
        'head': (0.8, 0, 1.72),
    }
    for a, b in (
        ('rear', 'crank'),
        ('rear', 'seat'),
        ('crank', 'seat'),
        ('crank', 'head'),
        ('seat', 'head'),
        ('head', 'front'),
    ):
        wire([joints[a], joints[b]], 0.055, frame, smooth=False)
    wire([(-0.5, 0, 1.75), (-0.56, 0, 2.0)], 0.05, frame, smooth=False)
    box((0.6, 0.2, 0.1), frame, (-0.58, 0, 2.0), bevel=0.04)
    wire([(0.8, 0, 1.72), (0.76, 0, 2.1), (1.05, 0, 2.15), (1.1, 0, 1.95)], 0.045, frame)


def garage_shell(wall, floor, ceiling, back_y, left, right, high):
    """Block walls, a concrete floor and a ceiling with beams. The floor is at -3."""
    if wall:
        box((right - left, 0.4, high), wall, ((left + right) / 2, back_y + 0.2, -3))
        for x in (left - 0.2, right + 0.2):
            box((0.4, back_y + 14, high), wall, (x, back_y / 2 - 7, -3))
    box((right - left, back_y + 14, 0.4), floor, ((left + right) / 2, back_y / 2 - 7, -3.4))
    box((right - left, back_y + 14, 0.4), ceiling, ((left + right) / 2, back_y / 2 - 7, high - 3))
    for y in range(-2, int(back_y), 4):
        box((right - left, 0.3, 0.6), ceiling, ((left + right) / 2, y, high - 3.6), bevel=0.03)


@room('start', '#8a5630', 0.07, 0.15, at=(0, -11, 1.0), shift=0.0)
def start(cam):
    """Warm dusk. A garage, its door half open and one work lamp lit: a new phone begins here."""
    door_y = 15.0
    left, right = cam.x(0.13, door_y), cam.x(0.565, door_y)
    wall, metal = paint('#6a4630', 0.85, wear=0.25, scale=0.4, bump=0.3), brushed('#b99b80', 0.35)
    floor = paint('#4a3426', 0.32, wear=0.4, scale=0.35)
    garage_shell(None, floor, paint('#3a2619', 0.8), door_y, -17, 22, 11.5)
    # The wall with the opening in it, and the door drawn half up.
    box((20, 0.5, 12), wall, (left - 10, door_y, -3), bevel=0)
    box((30, 0.5, 12), wall, (right + 15, door_y, -3), bevel=0)
    slat = paint('#7d5a40', 0.45, wear=0.15)
    for i in range(5):
        box(
            (right - left, 0.24, 1.02),
            slat,
            ((left + right) / 2, door_y, 4.1 + i * 1.06),
            bevel=0.12,
        )
    box((right - left, 0.1, 0.1), metal, ((left + right) / 2, door_y - 0.1, 4.02), bevel=0.02)
    for x in (left - 0.1, right + 0.1):
        box((0.2, 0.5, 12), metal, (x, door_y - 0.1, -3), bevel=0.02)

    # Dusk outside: sky, a drive, roofs across the road with their windows lit, a street lamp.
    sky = glow_fade([(0.2, '#ff9c50'), (0.42, '#d9826a'), (0.75, '#2f6478')], 1.1)
    sheet([(-60, 90, -3), (80, 90, -3), (80, 90, 22), (-60, 90, 22)], sky)
    sheet(
        [(-60, door_y, -3.02), (80, door_y, -3.02), (80, 90, -3.02), (-60, 90, -3.02)],
        paint('#5a4a44', 0.35, wear=0.3),
    )
    dark = paint('#2a1e1c', 0.9)
    for u, w, h in ((0.17, 7, 3.0), (0.3, 9, 2.4), (0.44, 8, 3.2), (0.56, 9, 2.6)):
        x = cam.x(u, 60)
        roof = [(-w / 2 - 0.5, 0), (w / 2 + 0.5, 0), (w * 0.2, 1.9), (-w * 0.2, 1.9)]
        box((w, 4, h + 0.4), dark, (x, 62, -3.2), bevel=0)
        plate(roof, 4, dark, at=(x, 62, -3 + h), bevel=0.02)
    for u, z, wide, high in (
        (0.15, -1.6, 0.9, 1.0),
        (0.245, -1.4, 0.7, 0.8),
        (0.415, -1.7, 0.6, 1.1),
        (0.47, -1.5, 1.1, 0.9),
        (0.555, -1.2, 0.7, 0.7),
    ):
        box((wide, 0.1, high), glow('#ffb95e', 2.6), (cam.x(u, 59.8), 59.8, z), bevel=0)
    for u, y, z in ((0.2, 40, 3.4), (0.49, 48, 3.9), (0.565, 66, 4.4)):
        ball(0.16, glow('#ffd9a0', 28), (cam.x(u, y), y, z), steps=24)
        rod(0.06, z + 3, dark, (cam.x(u, y), y, -3))

    # A bicycle against the light, and a ladder and boxes in the gap.
    black = paint('#1a100b', 0.4, coat=0.3)
    with made() as cycle:
        bicycle(black, metal)
    cycle.place((cam.x(0.235, 12), 12, -3), (-6, 0, 4), 1.5)
    card = paint('#8f653c', 0.8, wear=0.1)
    for w, h, u, y, z in (
        (2.6, 1.7, 0.545, 11, -3),
        (2.1, 1.4, 0.555, 11, -1.3),
        (1.7, 1.2, 0.485, 11.5, -3),
    ):
        box((w, 1.8, h), card, (cam.x(u, y), y, z), (0, 0, 8), bevel=0.03)

    # The bench on the left with its clamp lamp, a vice and jars.
    top = wood('#4a2c18', '#8a5a34', rough=0.4)
    bench_x = cam.x(-0.045, 5)
    box((7.0, 3.0, 0.4), top, (bench_x, 5, -0.6), bevel=0.05)
    box((0.4, 0.4, 2.6), top, (bench_x + 3.0, 3.9, -3.1), bevel=0.04)
    for i, (dx, r, h) in enumerate([(1.2, 0.3, 0.8), (1.9, 0.24, 0.6), (2.6, 0.34, 1.0)]):
        rod(r, h, glass('#ffe3bf') if i % 2 else metal, (bench_x + dx, 4.6, -0.2), bevel=0.04)
    for i in range(6):
        box(
            (0.14, 0.1, random.uniform(0.9, 1.6)),
            (metal, top)[i % 2],
            (cam.x(0.01, 14.6) + i * 0.55, 14.6, 1.2),
            bevel=0.03,
        )
    with made() as lamp:
        anglepoise(
            black, paint('#c4552a', 0.3, coat=0.6), glow('#ffcf8c', 32), (1.9, 1.8), (18, 52), 132
        )
    lamp.place((cam.x(0.045, 5.4), 5.4, -0.2))
    spot(
        (cam.x(0.15, 5.4), 5.0, 2.6),
        (cam.x(0.13, 5), 4.8, -0.6),
        110,
        420,
        '#ffc27c',
        edge=1,
        size=0.3,
    )
    area((cam.x(0.36, 24), 24, 3), (cam.x(0.36, 5), 5, -3), 8, 1500, '#ffb887', height=4)


@room(
    'garage',
    '#5e4634',
    0.12,
    0.6,
    size=(1920, 890),
    dark_side=False,
    blur=8,
    lens=44,
    at=(0, -16, 2.6),
    shift=-0.13,
)
def garage(cam):
    """The home screen: the same garage at night. The game fills bench, shelves and trolley."""
    wall = paint('#5a4334', 0.85, wear=0.25, scale=0.4, bump=0.35)
    garage_shell(
        wall, paint('#4a3a2e', 0.3, wear=0.4, scale=0.35), paint('#33241a', 0.8), 9, -12, 12, 10.2
    )
    top, dark = wood('#5a3519', '#a06a3c', rough=0.35, coat=0.2), wood('#33200f', '#5e3c22')
    metal, black = brushed('#b8a898', 0.32), paint('#17110d', 0.4, coat=0.3)

    # The bench, with drawers at one end and a shelf below.
    box((9.0, 3.2, 0.42), top, (0, 3.4, -0.42), bevel=0.05)
    for x in (-4.1, 4.1):
        for y in (2.2, 4.6):
            box((0.4, 0.4, 2.6), dark, (x, y, -3), bevel=0.04)
    box((8.0, 2.4, 0.16), dark, (0, 3.4, -2.3), bevel=0.03)
    for z in (-1.05, -1.65, -2.25):
        box((2.2, 0.2, 0.54), dark, (3.0, 2.0, z), bevel=0.04)
        box((0.7, 0.12, 0.08), metal, (3.0, 1.86, z + 0.24), bevel=0.03)

    # Empty shelves on the back wall.
    for z in (1.7, 3.35, 5.0):
        box((10.4, 1.1, 0.16), top, (0, 8.4, z), bevel=0.03)
        for x in (-4.6, -1.55, 1.55, 4.6):
            box((0.1, 0.9, 0.1), black, (x, 8.5, z - 0.1), bevel=0.01)
            box((0.1, 0.1, 0.8), black, (x, 8.9, z - 0.8), bevel=0.01)

    # The wall on the left stays bare, for the list of what is going on, over a bicycle in the dark.
    with made() as cycle:
        bicycle(black, metal)
    cycle.place((-8.6, 7.6, -3), (-6, 0, 4), 1.35)

    # The garage door on the right: timber panels, and a row of panes with the night behind them.
    door_x, door_wide = 8.9, 6.4
    planks = wood('#5f3b20', '#935f34', (7, 7, 0.5), rough=0.5)
    rails = wood('#4d2f1a', '#7c5230', rough=0.5)
    box((door_wide, 0.2, 7.2), planks, (door_x, 8.95, -3), bevel=0)
    night = glow_fade([(0, '#3a6a86'), (1, '#122a44')], 0.7)
    for i in range(4):
        x = door_x + (i - 1.5) * 1.6
        box((1.3, 0.06, 1.25), night, (x, 8.83, 2.7), bevel=0)
        for z in (-2.7, -0.9, 0.9):
            box((1.3, 0.16, 1.5), planks, (x, 8.8, z), bevel=0.06)
        box((0.07, 0.12, 1.25), rails, (x, 8.76, 2.7), bevel=0)
    for i in range(5):
        box((0.3, 0.3, 7.2), rails, (door_x + (i - 2) * 1.6, 8.75, -3), bevel=0.03)
    for z in (2.45, 3.95):
        box((door_wide, 0.3, 0.26), rails, (door_x, 8.75, z), bevel=0.03)
    for x, z in ((6.3, 3.0), (6.75, 3.2), (8.35, 3.05), (9.4, 3.3), (9.8, 3.0)):
        ball(0.05, glow('#ffd9a0', 40), (x, 8.76, z), steps=16)

    # A trolley by the door. Its deck stays empty: the game stacks the cartons of an order there.
    for z in (-0.7, -2.45):
        box((2.8, 1.5, 0.12), metal, (6.65, 6.6, z - 0.12), bevel=0.04)
    for x in (5.35, 7.95):
        for y in (5.95, 7.25):
            box((0.1, 0.1, 2.0), black, (x, y, -2.75), bevel=0.01)
            rod(0.2, 0.12, black, (x, y + 0.06, -2.8), (90, 0, 0), bevel=0.03)
    wire(
        [(7.97, 5.95, -0.7), (8.2, 5.95, 0.4), (8.2, 7.25, 0.4), (7.97, 7.25, -0.7)],
        0.05,
        black,
        smooth=False,
    )

    # A clamp lamp at the end of the bench, and a pendant above the picture that lights the middle.
    with made() as lamp:
        anglepoise(
            black, paint('#c4552a', 0.3, coat=0.6), glow('#ffcf8c', 40), (1.7, 1.5), (16, 50), 130
        )
    lamp.place((-3.7, 4.0, 0), (0, 0, -8))
    spot((-2.3, 3.6, 2.4), (-2.0, 3.4, 0), 110, 160, '#ffc27c', edge=1, size=0.3)
    with made() as pendant:
        lathe(
            [(0.1, 1.0), (0.2, 0.8), (0.35, 0.72), (1.25, 0), (1.2, 0), (0.3, 0.66)],
            paint('#b04a24', 0.3, coat=0.7),
            steps=96,
        )
        ball(0.3, glow('#ffd9a0', 45), (0, 0, 0.05))
        wire([(0, 0, 1.0), (0, 0, 6)], 0.035, black, smooth=False)
    pendant.place((0, 3.2, 4.6))
    spot((0, 3.0, 4.6), (0, 3.5, 0), 120, 900, '#ffd0a0', edge=0.8, size=0.4)
    area((0, 1.5, 5.4), (0, 8.9, 2.6), 3, 420, '#ffcf9e')
    area((8.1, 8.0, 3.2), (5, 2, -2), 2.4, 60, '#8fc3e0')
    # Enough light on the trolley to find it.
    spot((5.6, 3.6, 5.2), (7.0, 6.8, -0.4), 58, 720, '#ffcf9e', edge=1, size=0.5)


@room('box', '#8a5a2c', 0.08, 0.35)
def packing(cam):
    """Brown paper and daylight. The packing line: a roller conveyor, boxes, a roll of paper."""
    stage(
        cam,
        paint('#7a4c22', 0.85, wear=0.2, scale=0.5, bump=0.2),
        wood('#3a2616', '#6e4a2c', rough=0.45),
    )
    kraft, pale = paint('#a8713a', 0.85, wear=0.08), paint('#d9b98a', 0.6)
    steel, black = brushed('#c9ccce', 0.25), paint('#1d140c', 0.45, coat=0.2)

    # The conveyor runs across the picture.
    for i in range(34):
        rod(0.2, 2.6, steel, (-8.2 + i * 0.52, 3.3, 0.55), (90, 0, 0), bevel=0.02)
    for y in (0.62, 3.34):
        box((24, 0.14, 0.42), black, (0, y, 0.34), bevel=0.04)

    def carton(w, d, h, x, y, z, turn=0, open_top=False):
        with made() as one:
            box((w, d, h), kraft, bevel=0.03)
            box((0.3, d + 0.02, h + 0.02), pale, bevel=0.0)
            if open_top:
                for side in (-1, 1):
                    box(
                        (w * 0.98, 0.04, d * 0.46),
                        kraft,
                        (0, side * d / 2, h),
                        (side * -38, 0, 0),
                        bevel=0.0,
                    )
        one.place((x, y, z), (0, 0, turn))

    carton(2.0, 1.8, 1.3, cam.x(0.035, 2), 2, 0.78, 6)
    carton(1.4, 1.4, 0.8, cam.x(0.03, 2), 2, 2.08, -9)
    carton(1.9, 1.7, 1.2, cam.x(0.2, 2), 2, 0.78, -5, open_top=True)

    # A roll of brown paper on a stand in the gap, with its end drawn off.
    with made() as paper:
        rod(0.95, 2.6, kraft, (-1.3, 0, 2.5), (0, 90, 0), bevel=0.02)
        rod(0.22, 3.0, black, (-1.5, 0, 2.5), (0, 90, 0), bevel=0.02)
        box((2.5, 0.03, 1.8), kraft, (0, -0.94, 0.7), bevel=0)
        for dx in (-1.45, 1.45):
            box((0.16, 0.5, 2.7), black, (dx, 0, 0), bevel=0.03)
    paper.place((cam.x(0.525, 5.2), 5.4, 0), (0, 0, -16))

    # Tape at the front.
    pipe(0.5, 0.3, 0.32, pale, (cam.x(0.235, -0.7), -0.7, 0), bevel=0.02)
    pipe(
        0.5, 0.3, 0.32, paint('#c06a34', 0.35, coat=0.4), (cam.x(0.165, -0.9), -0.9, 0), bevel=0.02
    )
    pipe(0.5, 0.3, 0.32, pale, (cam.x(0.165, -0.9) + 0.06, -0.88, 0.33), bevel=0.02)

    # Daylight: a window on the left, its light on the boxes, and a softer pool on the wall.
    left, right = cam.x(-0.03, 6.9), cam.x(0.175, 6.9)
    sky = glow_fade([(0, '#e6e9e2'), (1, '#9dbccb')], 0.9)
    box((right - left, 0.1, 5), sky, ((left + right) / 2, 6.95, 1.7), bevel=0)
    for x in (left, (left + right) / 2, right):
        box((0.2, 0.3, 5), black, (x, 6.8, 1.7), bevel=0.03)
    for z in (1.6, 3.55):
        box((right - left, 0.3, 0.2), black, ((left + right) / 2, 6.8, z), bevel=0.03)
    area(((left + right) / 2, 6.5, 3.4), (0.5, 0.5, 0.4), 3.4, 520, '#dcebf0')
    spot((-5, -2, 7.5), (cam.x(PHONE, 7), 7, 2.0), 50, 3000, '#f6e8d2', edge=1, size=0.6)
    area((-8, -6, 5), (-3, 1, 1), 2.2, 260, '#e6f0f2')
