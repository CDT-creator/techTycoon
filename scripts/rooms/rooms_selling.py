"""The places a phone is sent out from: the shop and the warehouse."""

import random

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
    rod,
    rounded,
    sheet,
    solid,
    spot,
    wire,
    wood,
)
from rooms import PHONE, room, stage
from rooms_making import hall


@room('shop', '#4b8a3a', 0.10, 0.3)
def shop(cam):
    """Leaf green. Boxed phones over a price rail, a till, and the street on a wet evening."""
    front = 9.0
    wall = paint('#3f7a35', 0.7, wear=0.15, scale=0.5)
    timber, dark = wood('#5c3d20', '#a9773f', rough=0.45), paint('#10200c', 0.4, coat=0.4)
    brass = brushed('#d8b063', 0.25)
    stage(cam, wall, wood('#22381a', '#4f6d35', rough=0.35, coat=0.3), wall_y=60, edge_y=3.2)

    # The shop window: a frame, a low sill, and an awning's edge outside.
    left, right, sill = cam.x(0.255, front), cam.x(0.585, front), 0.1
    box((30, 0.4, 16), wall, (left - 15, front, -5), bevel=0)
    box((30, 0.4, 16), wall, (right + 15, front, -5), bevel=0)
    box((right - left, 0.5, 5), wall, ((left + right) / 2, front, sill - 5), bevel=0)
    for u in (0.255, 0.475, 0.585):
        box((0.22, 0.6, 10), dark, (cam.x(u, front), front - 0.1, sill), bevel=0.03)
    box((right - left, 0.9, 0.2), dark, ((left + right) / 2, front - 0.3, sill), bevel=0.03)
    for i in range(12):
        scallop = (paint('#d9e6c4', 0.8), paint('#3f8a34', 0.8))[i % 2]
        x = left + (i + 0.5) * (right - left) / 12
        plate(
            rounded((right - left) / 12, 1.1, 0.3, (0, 0)),
            0.06,
            scallop,
            at=(x, front + 1.2, 5.9),
            bevel=0.02,
        )

    # The street: dusk, lit fronts across the road, lamps, and all of it again in the wet.
    sheet(
        [(-90, 58, -4), (90, 58, -4), (90, 58, 34), (-90, 58, 34)],
        glow_fade([(0.16, '#f0a864'), (0.3, '#8f9a92'), (0.5, '#2f6678')], 0.7),
    )
    sheet(
        [(-60, 12, -3), (60, 12, -3), (60, 58, -3), (-60, 58, -3)],
        paint('#2c3a34', 0.16, coat=0.6, wear=0.3),
    )
    facade = paint('#1d2b22', 0.9)
    for i, u in enumerate((0.22, 0.30, 0.375, 0.445, 0.515, 0.585)):
        x, wide, tall = cam.x(u, 40), 3.6, (5.6, 7.0, 4.8, 6.4, 5.4, 6.6)[i]
        box((wide, 3, tall), facade, (x, 42, -3), bevel=0)
        colour = ('#ffd08a', '#ffb45e', '#cfe9a6', '#ffdca4', '#ff9a5a', '#ffd08a')[i]
        box((wide * 0.72, 0.1, 2.0), glow(colour, 1.7), (x, 40.4, -2.4), bevel=0)
        for k in range(2):
            if (i + k) % 3:
                box(
                    (0.7, 0.1, 1.0),
                    glow('#ffcf8c', 1.3),
                    (x - 0.8 + k * 1.5, 40.4, 0.9 + (i % 2) * 0.9),
                    bevel=0,
                )
    for u, y, z in ((0.285, 22, 3.6), (0.43, 28, 3.7), (0.53, 34, 3.8)):
        ball(0.17, glow('#ffe2b0', 40), (cam.x(u, y), y, z), steps=24)
        rod(0.06, z + 3, dark, (cam.x(u, y), y, -3), steps=12)
    for u, y, tint in (
        (0.40, 26, '#fff3d8'),
        (0.425, 26, '#fff3d8'),
        (0.50, 31, '#ff4a36'),
        (0.52, 31, '#ff4a36'),
    ):
        ball(0.13, glow(tint, 45), (cam.x(u, y), y, -1.9), steps=24)

    # Shelves of boxed phones, each shelf with its price rail.
    boxes = [
        paint(c, 0.5, coat=0.3) for c in ('#f2efe4', '#2b3a2c', '#e9724a', '#cfe39a', '#e9c45a')
    ]
    mark = paint('#8aa07a', 0.6)
    x0, y0, wide = cam.x(0.075, 3.4), 3.6, 5.2
    box((wide + 0.3, 0.2, 8.4), paint('#2f5c28', 0.7), (x0, y0 + 0.9, 0), bevel=0.03)
    for side in (-1, 1):
        box((0.18, 1.7, 8.4), timber, (x0 + side * (wide / 2 + 0.1), y0, 0), bevel=0.03)
    for row, z in enumerate((0.5, 2.35, 4.2)):
        box((wide, 1.7, 0.14), timber, (x0, y0, z), bevel=0.02)
        box((wide, 0.06, 0.3), glow('#f4f0d8', 0.6), (x0, y0 - 0.9, z - 0.13), bevel=0.01)
        for i in range(5):
            box(
                (0.46, 0.05, 0.24),
                (dark, paint('#e2552f', 0.5))[(i + row) % 3 == 1],
                (x0 - 2.0 + i * 1.0, y0 - 0.94, z - 0.1),
                bevel=0.01,
            )
        for i in range(5):
            colour = boxes[(i * 2 + row) % 5]
            count = 1 + (i + row) % 2
            for k in range(count):
                at = (x0 - 2.0 + i * 1.0, y0 - 0.25 - k * 0.5, z + 0.14)
                box((0.78, 0.4, 1.36), colour, at, (0, 0, random.uniform(-4, 4)), bevel=0.03)
                box((0.36, 0.02, 0.66), mark, (at[0], at[1] - 0.215, z + 0.5), bevel=0)

    # The till on the counter, its small screen lit.
    with made() as till:
        box((2.3, 1.8, 0.62), dark, bevel=0.08)
        box((2.0, 0.06, 0.4), paint('#24361f', 0.4), (0, -0.92, 0.1), bevel=0.02)
        solid(
            'slope',
            [
                (-1.1, -0.85, 0.62),
                (1.1, -0.85, 0.62),
                (1.1, 0.7, 0.62),
                (-1.1, 0.7, 0.62),
                (-1.1, -0.1, 1.3),
                (1.1, -0.1, 1.3),
                (1.1, 0.7, 1.3),
                (-1.1, 0.7, 1.3),
            ],
            [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)],
            paint('#e6e2cf', 0.4, coat=0.4),
        )
        for row in range(3):
            for i in range(4):
                key = paint(('#5e8f4a', '#e9724a')[i == 3], 0.4)
                box(
                    (0.3, 0.2, 0.1),
                    key,
                    (-0.75 + i * 0.42, -0.62 + row * 0.2, 0.8 + row * 0.18),
                    (42, 0, 0),
                    bevel=0.02,
                )
        box((1.7, 0.2, 0.8), dark, (0, 0.35, 1.5), (-8, 0, 0), bevel=0.05)
        box((1.45, 0.03, 0.55), glow('#c8f28a', 1.6), (0, 0.22, 1.62), (-8, 0, 0), bevel=0)
        rod(0.08, 0.4, dark, (0, 0.4, 1.2))
    till.place((cam.x(0.205, 0.3), 0.3, 0), (0, 0, 14), 0.9)

    # In the gap: a stand with one box and its price, under a small brass lamp.
    x = cam.x(0.528, 1.8)
    lathe(
        [(0, 0), (0.95, 0), (0.95, 0.5), (0.85, 0.58), (0, 0.58)], timber, (x, 1.9, 0), bevel=0.02
    )
    with made() as shown:
        box((1.0, 0.5, 1.75), boxes[0], bevel=0.03)
        box((0.5, 0.02, 0.9), paint('#e9724a', 0.5), (0, -0.26, 0.45), bevel=0)
    shown.place((x - 0.1, 1.9, 0.58), (0, 0, -16))
    plate(
        rounded(0.75, 0.5, 0.06, (0, 0.25)),
        0.04,
        paint('#f2efe4', 0.7),
        at=(x + 0.35, 1.05, 0.58),
        turn=(-14, 0, -12),
        bevel=0.01,
    )
    for u, z in ((0.17, 4.75), (0.53, 4.6)):
        lamp_x = cam.x(u, 2.6)
        lathe([(0.1, 0.7), (0.2, 0.6), (0.75, 0), (0.7, 0)], brass, (lamp_x, 2.6, z))
        ball(0.24, glow('#ffdc9c', 28), (lamp_x, 2.6, z - 0.02), steps=24)
        rod(0.03, 5, dark, (lamp_x, 2.6, z + 0.7), steps=12)
    spot((cam.x(0.13, 1), 0.6, 6.6), (x0, y0, 2.6), 80, 620, '#ffe3ac', edge=1, size=0.5)
    spot((x, 1.0, 4.4), (x, 1.9, 0.6), 80, 130, '#ffe3ac', edge=1, size=0.3)
    area((-8, -5, 6), (-3, 1, 1), 2.4, 300, '#f0f6d8')


@room('warehouse', '#8a744c', 0.10, 0.3)
def warehouse(cam):
    """Sand. Pallets of cartons by a loading door, with the day outside."""
    card = [paint(c, 0.85, wear=0.1) for c in ('#b08a55', '#a57d49', '#bd9862')]
    tape, timber = paint('#d9c08e', 0.55), wood('#8a6a3e', '#c4a36a', rough=0.7)
    steel, dark = brushed('#b8ae98', 0.35), paint('#2a2214', 0.6)
    back = 22
    hall(
        paint('#7d6b4a', 0.4, wear=0.35, scale=0.3, coat=0.15),
        paint('#8d7a55', 0.85, wear=0.2, scale=0.3),
        back,
        -22,
        40,
        10,
    )

    # The loading door, drawn three quarters up, and the yard beyond it in full daylight.
    left, right = cam.x(0.232, back), cam.x(0.512, back)
    middle, wide = (left + right) / 2, right - left
    day = glow_fade([(0, '#a8987a'), (0.3, '#e0d3b4'), (1, '#b9cdd6')], 0.42)
    box((wide, 0.1, 8.2), day, (middle, back - 0.1, -3.4), bevel=0)
    for i in range(6):
        box((wide, 0.24, 0.62), steel, (middle, back - 0.3, 4.4 + i * 0.66), bevel=0.08)
    for x in (left - 0.2, right + 0.2):
        box((0.5, 0.7, 13), dark, (x, back - 0.4, -3.4), bevel=0.03)
    # A lorry has backed up. It stands where the phone will, so that the day shows round both.
    x, y = cam.x(PHONE, back), back - 0.3
    box((3.7, 0.1, 4.6), paint('#d9d0b8', 0.6), (x, y, -1.9), bevel=0.04)
    for dx, broad, tall, z in (
        (0, 0.08, 4.5, -1.85),
        (-1.35, 0.7, 1.2, -3.2),
        (1.35, 0.7, 1.2, -3.2),
    ):
        box((broad, 0.1, tall), dark, (x + dx, y - 0.1, z), bevel=0.02)
    box((3.7, 0.1, 0.3), dark, (x, y - 0.1, -2.1), bevel=0.02)
    for dx in (-1.6, 1.6):
        box((0.3, 0.1, 0.3), glow('#e8412a', 1.6), (x + dx, y - 0.2, -2.1), bevel=0)

    def pallet(x, y, z=0.0, layers=3, turn=0.0, size=1.0):
        """A pallet with cartons on it, two by two."""
        with made() as load:
            for px in (-1.3, 0, 1.3):
                box((0.3, 2.6, 0.3), timber, (px, 0, 0.1), bevel=0.02)
            for i in range(5):
                box((3.0, 0.42, 0.12), timber, (0, -1.1 + i * 0.55, 0.4), bevel=0.02)
            for k in range(layers):
                for i, (px, py) in enumerate(
                    ((-0.72, -0.6), (0.72, -0.6), (-0.72, 0.62), (0.72, 0.62))
                ):
                    if k == layers - 1 and i == 1:
                        continue
                    lie = (px + random.uniform(-0.03, 0.03), py, 0.52 + k * 1.12)
                    box((1.4, 1.16, 1.1), card[(i + k) % 3], lie, bevel=0.03)
                    box((0.24, 1.17, 1.105), tape, lie, bevel=0)
                    if py < 0:
                        box(
                            (0.42, 0.02, 0.3),
                            paint('#efe6cf', 0.8),
                            (lie[0] + 0.38, py - 0.59, lie[2] + 0.2),
                            bevel=0,
                        )
        load.place((x, y, z), (0, 0, turn), size)

    floor = -3.4
    pallet(cam.x(0.045, 7), 7, floor, 5, 10, 1.25)
    pallet(cam.x(0.178, 11.5), 11.5, floor, 3, -6, 1.2)
    pallet(cam.x(0.56, 9), 9, floor, 4, -12, 1.2)

    # A hand truck stands against the daylight.
    with made() as sack_truck:
        for dx in (-0.5, 0.5):
            wire([(dx, 0, 0.3), (dx, 0, 3.6), (dx * 0.8, -0.3, 4.1)], 0.07, dark)
        for z in (0.9, 1.7, 2.5, 3.3):
            box((1.0, 0.1, 0.1), dark, (0, 0, z), bevel=0.02)
        box((1.3, 0.8, 0.08), dark, (0, -0.4, 0.14), bevel=0.01)
        for dx in (-0.6, 0.6):
            rod(0.34, 0.16, dark, (dx - 0.08, 0.2, 0.34), (0, 90, 0), bevel=0.03)
    sack_truck.place((cam.x(0.468, 10), 10, floor), (-8, 0, 14), 1.05)

    # The packing bench in front, and the delivery note on a clipboard against a carton.
    box((60, 14, 0.5), wood('#4d3a20', '#8a6d42', rough=0.5), (0, -5.0, -0.5), bevel=0.06)
    box((1.6, 0.8, 1.5), card[2], (cam.x(0.2, 1.2), 1.2, 0), (0, 0, 14), bevel=0.03)
    with made() as clipboard:
        box((1.7, 2.3, 0.08), wood('#6a4a26', '#a37a45'), bevel=0.03)
        for i in range(3):
            box(
                (1.5, 2.0, 0.02),
                paint('#efe6cf', 0.8),
                (0, -0.08, 0.08 + i * 0.02),
                (0, 0, i - 1),
                bevel=0,
            )
        for i in range(6):
            box((1.0 if i % 3 else 0.7, 0.07, 0.01), dark, (-0.12, 0.5 - i * 0.26, 0.145), bevel=0)
        box((0.8, 0.26, 0.16), steel, (0, 1.05, 0.07), bevel=0.05)
    clipboard.place((cam.x(0.2, 0.5), 0.5, 0.98), (74, 0, 14), 0.86)
    with made() as gun:
        # A tape gun, as anybody who has moved house knows.
        rod(0.55, 0.4, paint('#c8502a', 0.35, coat=0.5), (0, 0.2, 0.55), (90, 0, 0), bevel=0.04)
        rod(0.3, 0.46, tape, (0, 0.23, 0.55), (90, 0, 0), bevel=0.02)
        box((1.0, 0.3, 0.18), dark, (0.5, 0, 0.1), bevel=0.05)
    gun.place((cam.x(0.095, 0.2), 0.2, 0), (0, 0, -14))

    # Daylight from the door on the floor and the loads, and a lamp over the bench.
    area((middle, back - 1, 1.5), (middle, 4, -3.2), 7, 1500, '#f2ecd8', height=5)
    spot((-5, 0, 8), (cam.x(0.1, 9), 9, -1), 70, 2600, '#ffe6b4', edge=1, size=0.8)
    area((-8, -6, 6), (-3, 0, 0), 2.4, 420, '#ffe9c0')
