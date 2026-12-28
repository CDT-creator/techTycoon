"""Renders one room or one object with Blender's Cycles and saves it for the game.

    python scripts/rooms/render.py room optics
    python scripts/rooms/render.py object power

Needs Blender as a Python module (pip install bpy). A room takes a minute or two on four cores.
While working on a set, `--draft DIR` writes a small, quick PNG to DIR instead, and `--sharp`
turns the lens blur off to show the layout. `--again` keeps the light of the last render and only
repeats what follows: the film curve, the panel colour, the grain and the saving.
"""

import argparse
import re
import tempfile
from argparse import RawDescriptionHelpFormatter as RawText
from pathlib import Path

import numpy as np

import kit
import objects
import objects_making  # noqa: F401 (these add what they hold to the lists)
import objects_selling  # noqa: F401
import rooms
import rooms_making  # noqa: F401
import rooms_selling  # noqa: F401
import rooms_telling  # noqa: F401

SOURCE = Path(__file__).parents[2] / 'src'
LAST = Path(tempfile.gettempdir()) / 'tech-tycoon-renders'

# Where the dark side of a room begins, and where nothing but the panel colour is left.
DARK_FROM, DARK_AT = 0.5, 0.66


def panels():
    """The flat colour of each room's dark side, as the game knows it."""
    table = (SOURCE / 'ui/lab/rooms.ts').read_text()
    return dict(re.findall(r"^  (\w+): \{.*?panel: '(#\w{6})'", table, re.M | re.S))


def screen(colour):
    return np.array([int(colour[i : i + 2], 16) / 255 for i in (1, 3, 5)], dtype=np.float32)


def smoothstep(low, high, x):
    t = np.clip((x - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def grade(picture, panel, dark_side, lift):
    """Gives shadows the room's colour, sinks the right side into the panel and adds film grain."""
    height, width = picture.shape[:2]
    out = picture[..., :3]
    # Shadows never fall below a deep tone of the room, as on film.
    out = 1 - (1 - out) * (1 - panel * (1 if lift else 0.45))
    if dark_side:
        across = (np.arange(width) + 0.5) / width
        out = out + (panel - out) * smoothstep(DARK_FROM, DARK_AT, across)[None, :, None]
    # Grain hides the steps that eight bits leave in dark, smooth gradients.
    grain = np.random.default_rng(1).normal(0, 1, (height, width, 1))
    out = np.clip(out + grain * 0.0105, 0, 1)
    return np.dstack([out, np.ones((height, width))])


def expose(name, args, samples, **options):
    """The light that falls on the film, from a new render or from the last one."""
    LAST.mkdir(exist_ok=True)
    path = f'{LAST}/{args.kind}-{name}.exr'
    return kit.load(path) if args.again else kit.render(samples, path=path, **options)


def room(name, args):
    set_up = rooms.ROOMS[name]
    kit.new_scene(set_up.ambient, set_up.fill)
    cam = kit.Camera(*set_up.size, **set_up.camera)
    set_up.build(cam)
    if args.sharp:
        cam.blur_off()
    if set_up.dark_side:
        kit.only_left(DARK_AT + 0.02)
    light = expose(name, args, 32 if args.draft else 96, scale=0.5 if args.draft else 1)
    picture = kit.develop(kit.bloom(light), set_up.exposure, path=f'{LAST}/picture.png')
    return grade(picture, screen(panels()[name]), set_up.dark_side, set_up.lift)


def small_object(name, args):
    """Rendered large, then brought down to 144 pixels so every edge is clean."""
    kit.new_scene('#8d8a86', 0.5)
    objects.light_table()
    objects.OBJECTS[name](objects.Shelf())
    kit.frame_object()
    light = expose(name, args, 24 if args.draft else 96, transparent=True)
    alpha = light[..., 3:]
    light = np.dstack([light[..., :3] / np.maximum(alpha, 1e-4), np.ones_like(alpha)])
    colour = kit.develop(light, objects.EXPOSURE, objects.LOOK, path=f'{LAST}/picture.png')[..., :3]
    # The film curve mutes colour, which a picture this small cannot afford.
    grey = colour.mean(axis=2, keepdims=True)
    colour = np.clip(grey + (colour - grey) * 1.22, 0, 1)
    step = colour.shape[0] // 144
    whole = np.dstack([colour * alpha, alpha]).reshape(144, step, 144, step, 4).mean(axis=(1, 3))
    alpha = whole[..., 3:]
    return np.dstack([np.clip(whole[..., :3] / np.maximum(alpha, 1e-3), 0, 1), alpha])


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=RawText)
    parser.add_argument('kind', choices=['room', 'object'])
    parser.add_argument('name')
    parser.add_argument('--draft', metavar='DIR')
    parser.add_argument('--sharp', action='store_true')
    parser.add_argument('--again', action='store_true')
    args = parser.parse_args()
    picture = (room if args.kind == 'room' else small_object)(args.name, args)
    if args.draft:
        kit.save(picture, f'{args.draft}/{args.kind}-{args.name}.png', 'PNG')
    else:
        path = SOURCE / f'assets/{args.kind}s/{args.name}.webp'
        kit.save(picture, str(path), 'WEBP', 80 if args.kind == 'room' else 90)


if __name__ == '__main__':
    main()
