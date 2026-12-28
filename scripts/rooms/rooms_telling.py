"""The places where a phone meets the world: the stage and the newsroom."""

import math
import random

from mathutils import Vector

from kit import (
    Nodes,
    area,
    ball,
    box,
    brushed,
    glow,
    glow_fade,
    lathe,
    linear,
    made,
    paint,
    plate,
    rod,
    rounded,
    solid,
    spot,
    wire,
    wood,
)
from rooms import anglepoise, room, stage


def haze(lamp, foot, radius):
    """A cone of dust in a beam: light without a surface, fading towards the edge and the floor."""
    n = Nodes('haze')
    facing = n.add('LayerWeight', {'Blend': 0.5}).outputs['Facing']
    soft = n.add('Math', {0: 1.0, 1: facing}, operation='SUBTRACT').outputs[0]
    soft = n.add('Math', {0: soft, 1: 2.2}, operation='POWER').outputs[0]
    along = n.add('SeparateXYZ', {'Vector': n.add('TexCoord').outputs['Generated']}).outputs[2]
    fall = n.add('MapRange', {'Value': along, 'To Min': 0.0, 'To Max': 0.2}).outputs[0]
    cloud = n.span(n.noise(0.35, detail=5), 0.65, 1.35)
    power = n.add('Math', {0: soft, 1: fall}, operation='MULTIPLY').outputs[0]
    power = n.add('Math', {0: power, 1: cloud}, operation='MULTIPLY').outputs[0]
    light = n.add('Emission', {'Color': linear('#ffeccd'), 'Strength': power})
    mix = n.add('AddShader', {0: light.outputs[0], 1: n.add('BsdfTransparent').outputs[0]})
    n.set(n.out.inputs['Surface'], mix.outputs[0])
    cone = lathe([(radius, 0), (0.12, (lamp - foot).length)], n.material, steps=96)
    cone.location = foot
    cone.rotation_euler = (lamp - foot).to_track_quat('Z', 'Y').to_euler()
    cone.visible_shadow = False


@room('stage', '#3a3350', 0.03, 0.55, dark_side=False, lift=True, focus=17, blur=13, blur_at=40)
def theatre(cam):
    """Near black. One beam in a dark theatre, an empty place in it, the backs of the audience."""
    deck, middle = -0.9, cam.x(0.46, 14)
    boards = wood('#3a2f36', '#6e5c62', (9, 0.35, 9), rough=0.24, coat=0.4)
    box((70, 12, 1.2), boards, (0, 15, deck - 1.2), bevel=0.05)
    # The curtain hangs in folds behind the light.
    velvet = paint('#4a2140', 0.8, sheen=0.6)
    folds = [
        (-32 + i * 0.2, 0.4 * math.sin(i * 0.62) + 0.14 * math.sin(i * 1.7)) for i in range(321)
    ]
    verts = [(x, 20.5 + y, z) for z in (deck, 18) for x, y in folds]
    solid('curtain', verts, [(i, i + 1, i + 322, i + 321) for i in range(320)], velvet)

    # The beam, and the dust that shows it.
    lamp, foot = Vector((middle - 2.6, 9.0, 15)), Vector((middle, 14, deck))
    spot(lamp, foot, 24, 34000, '#fff0d6', edge=0.25, size=0.12)
    haze(lamp, foot, 3.35)
    for x in (-11, 11):
        spot(
            (middle + x, 12, 12), (middle + x * 1.15, 20.5, 5), 110, 1500, '#c98adf', edge=1, size=1
        )

    # Rows of heads, each nearer and lower than the last; here and there a phone held up.
    cloth = paint('#1a1520', 0.9, sheen=0.3)
    hair = [paint(c, 0.6, sheen=0.4) for c in ('#1c151b', '#33211c', '#15131c')]
    for row, (y, up) in enumerate(((7.4, 0.265), (5.4, 0.225), (3.2, 0.175), (1.0, 0.115))):
        reach = 0.52 * cam.wide * (y + 11)
        count = int(2 * reach / 1.02)
        for i in range(count + 1):
            x = -reach + (i + 0.5 * (row % 2) + random.uniform(-0.18, 0.18)) * 1.02
            top = cam.z(up, y) + random.uniform(-0.14, 0.1)
            size = random.uniform(0.25, 0.3)
            colour = hair[(i * 2 + row) % 3]
            ball(size, colour, (x, y, top - 2.3 * size), squash=random.uniform(1.05, 1.25))
            if (i + row) % 5 == 0:
                ball(size * 0.45, colour, (x, y, top - 0.06))
            elif (i + row) % 5 == 2:
                locks = [
                    (0.34, -0.5),
                    (0.35, -0.1),
                    (0.31, 0.14),
                    (0.21, 0.31),
                    (0.1, 0.39),
                    (0, 0.41),
                ]
                lathe(locks, colour, (x, y, top - 0.44))
            shoulders = [(0.56, -1.6), (0.52, -0.16), (0.34, 0.04), (0.13, 0.12), (0.13, 0.3)]
            lathe(shoulders, cloth, (x, y, top - 0.78))
    for u, up, turn in (
        (0.04, 0.27, 8),
        (0.135, 0.2, -6),
        (0.235, 0.29, 5),
        (0.7, 0.28, -9),
        (0.775, 0.19, 4),
        (0.9, 0.265, 7),
    ):
        with made() as held:
            plate(rounded(0.26, 0.48, 0.05), 0.04, cloth, bevel=0.01)
            face = rounded(0.21, 0.4, 0.02)
            plate(face, 0.02, glow('#bcd0ff', 1.1), at=(0, -0.03, 0), bevel=0.002)
            wire([(0, 0.08, -0.2), (0.08, 0.08, -1.3)], 0.08, cloth)
        held.place(cam.spot(u, up, 4), (0, turn, 0))
    # What the stage throws back: a warm edge on every head.
    area((middle, 14, 3.4), (middle, 3, -0.5), 6, 800, '#ffdcae', height=1.2)


@room('newsroom', '#3d4258', 0.08, 0.25, dark_side=False, lift=True)
def newsroom(cam):
    """Ink and warm paper. Sheets come off the press by a desk lamp, late, with the town asleep."""
    wall = paint('#262833', 0.75, wear=0.2, scale=0.5)
    stage(cam, wall, wood('#17141a', '#38302f', rough=0.35, coat=0.3))
    paper = paint('#eadfc6', 0.85, wear=0.05)
    ink, iron = paint('#1b1b22', 0.6), paint('#15161c', 0.4, coat=0.4)
    steel, brass = brushed('#9aa0ad', 0.28), brushed('#cf9f58', 0.24)

    def page(wide=1.7, tall=2.3, picture='#8d8478'):
        """A printed sheet, lying face up: a headline, a picture and two columns of lines."""
        box((wide, tall, 0.02), paper, bevel=0)
        box((wide * 0.84, tall * 0.1, 0.01), ink, (0, tall * 0.38, 0.02), bevel=0)
        box(
            (wide * 0.5, tall * 0.32, 0.01),
            paint(picture, 0.8),
            (-wide * 0.17, tall * 0.1, 0.02),
            bevel=0,
        )
        for i in range(12):
            if i > 5:
                box(
                    (wide * 0.38, 0.04, 0.01),
                    ink,
                    (-wide * 0.22, tall * (0.27 - i * 0.055), 0.02),
                    bevel=0,
                )
            box(
                (wide * 0.38, 0.04, 0.01),
                ink,
                (wide * 0.22, tall * (0.27 - i * 0.055), 0.02),
                bevel=0,
            )

    # The press: two cylinders in an iron frame, and the web of paper that runs over them.
    with made() as press:
        for x in (-1.95, 1.95):
            box((0.3, 2.0, 5.0), iron, (x, 0.3, 0), bevel=0.14)
        for z, r in ((3.65, 0.72), (0.95, 0.72)):
            rod(r, 3.6, steel, (-1.8, 0.1, z), (0, 90, 0), bevel=0.02)
        box((3.1, 0.04, 2.75), paper, (0, -0.66, 0.95), bevel=0)
        for x in (-0.78, 0.78):
            with made() as printed:
                page(1.45, 2.3, '#a8664c' if x > 0 else '#7c8494')
            printed.place((x, -0.7, 2.3), (90, 0, 0))
        rod(0.62, 0.16, brass, (1.98, 0.1, 3.65), (0, 90, 0), bevel=0.04)
    press.place((cam.x(0.055, 4.2), 4.2, 0), (0, 0, 20), 0.95)

    # Fresh sheets hung up to dry, and a bundle tied with string.
    line_y = 5.2
    wire(
        [
            (cam.x(0.17, line_y), line_y, 4.0),
            (cam.x(0.36, line_y), line_y, 3.65),
            (cam.x(0.56, line_y), line_y, 4.05),
        ],
        0.03,
        steel,
    )
    for i, u in enumerate((0.235, 0.315, 0.405, 0.49)):
        with made() as hung:
            page(1.45, 2.0, ('#8d8478', '#b06a4c', '#6e7685', '#8d8478')[i])
        hung.place((cam.x(u, line_y), line_y, 2.7 + 0.06 * (i % 2)), (84, (3, -4, 2, -3)[i], 0))
    x = cam.x(0.225, 0.2)
    for i in range(16):
        with made() as copy:
            page(2.0, 2.7) if i == 15 else box((2.0, 2.7, 0.05), paper, bevel=0)
        copy.place(
            (x + random.uniform(-0.04, 0.04), 0.1, i * 0.07), (0, 0, 14 + random.uniform(-2, 2))
        )
    with made() as string:
        box((2.06, 0.08, 1.14), ink, (0, 0, 0), bevel=0)
    string.place((x, 0.1, 0), (0, 0, 14))

    with made() as lamp:
        anglepoise(
            brass, paint('#b8402f', 0.35, coat=0.6), glow('#ffd59c', 34), (2.0, 1.9), (26, 50), 130
        )
    lamp.place((cam.x(0.13, 1.6), 1.6, 0), (0, 0, 4))

    # The window at night, far enough to the right to leave the wall between for words.
    low, high = cam.x(0.80, 6.9), cam.x(0.97, 6.9)
    night = glow_fade([(0, '#38486e'), (0.5, '#161d38')], 0.16)
    box((high - low, 0.1, 4.2), night, ((low + high) / 2, 6.95, 2.2), bevel=0)
    for i in range(3):
        box((0.14, 0.3, 4.4), iron, (low + i * (high - low) / 2, 6.8, 2.1), bevel=0.02)
    for z in (2.1, 4.2, 6.3):
        box((high - low, 0.3, 0.14), iron, ((low + high) / 2, 6.8, z), bevel=0.02)
    for _ in range(12):
        at = (random.uniform(low + 0.2, high - 0.2), 6.85, random.uniform(2.35, 3.3))
        ball(0.035, glow(random.choice(['#ffb865', '#ffd9a0']), 0.7), at, steps=12)

    spot(
        (cam.x(0.21, 1.6), 1.4, 3.3),
        (cam.x(0.215, 0.4), 0.3, 0.6),
        100,
        260,
        '#ffcf96',
        edge=1,
        size=0.4,
    )
    spot((cam.x(0.16, 2), 1.2, 5.6), (cam.x(0.33, 6), 6, 2.6), 62, 700, '#ffdcae', edge=1, size=0.6)
    area((-8, -5, 6), (-4, 2, 1), 2.4, 220, '#cdd6f0')
