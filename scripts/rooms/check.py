"""Checks the finished pictures against the rules the lab relies on.

    python scripts/rooms/check.py

Text must be readable on every panel, the parts of each room where words lie must be dark, and the
pictures must stay small, as the preview carries all of them in one file.
"""

import re
import sys

import numpy as np

import kit
from render import SOURCE

TEXT = '#f5f1ea'
WEIGHTS = np.array([0.2126, 0.7152, 0.0722])
# Where the controls lie in a room that does not say so itself: left, top, right, bottom.
DARK_SIDE = (0.58, 0, 1, 1)
# In kilobytes.
ROOMS_LIMIT, OBJECTS_LIMIT = 600, 260


def contrast(one, other):
    high, low = sorted(
        (float(np.dot(kit.linear(c)[:3], WEIGHTS)) for c in (one, other)), reverse=True
    )
    return (high + 0.05) / (low + 0.05)


def luminance(path):
    screen = kit.load(str(path), 'Non-Color')[..., :3]
    light = np.where(screen <= 0.04045, screen / 12.92, ((screen + 0.055) / 1.055) ** 2.4)
    return light @ WEIGHTS


def entries():
    """Name, panel, glow and the parts for words of each room, as the game knows them."""
    table = (SOURCE / 'ui/lab/rooms.ts').read_text()
    pattern = r"^  (\w+): \{(.*?panel: '(#\w{6})'.*?glow: '(#\w{6})'.*?)\},$"
    for name, entry, panel, glow in re.findall(pattern, table, re.M | re.S):
        words = entry.partition('words:')[2]
        parts = [
            [float(n) for n in part.split(',')] for part in re.findall(r'\[([\d., ]+)\]', words)
        ]
        yield name, panel, glow, parts or [DARK_SIDE]


def brightest(light, parts):
    """The brightest spot in the parts where words lie, leaving out a stray grain."""
    height, width = light.shape
    spots = []
    for left, top, right, bottom in parts:
        rows = slice(round(top * height), round(bottom * height))
        cut = light[rows, round(left * width) : round(right * width)]
        spots.append(float(np.percentile(cut, 99.9)))
    return max(spots)


def main():
    failed = False
    total = 0
    print(f'{"room":10}{"KB":>6}{"text":>7}{"glow":>7}{"brightest under words":>24}')
    for name, panel, glow, parts in entries():
        path = SOURCE / f'assets/rooms/{name}.webp'
        size = path.stat().st_size / 1024
        total += size
        text_ratio, glow_ratio = contrast(TEXT, panel), contrast(glow, panel)
        good = text_ratio >= 7 and glow_ratio >= 4.5
        dark = ''
        if name != 'garage':  # The home screen has no dark side.
            spot = brightest(luminance(path), parts)
            good = good and spot < 0.12
            dark = f'{spot:.1%}'
        failed = failed or not good
        verdict = '' if good else '  FAILS'
        ratios = f'{text_ratio:7.1f}{glow_ratio:7.1f}'
        print(f'{name:10}{size:6.1f}{ratios}{dark:>24}{verdict}')
    objects = sum(p.stat().st_size for p in (SOURCE / 'assets/objects').glob('*.webp')) / 1024
    print(f'All rooms {total:.0f} KB (limit {ROOMS_LIMIT}), all objects {objects:.0f} KB ', end='')
    print(f'(limit {OBJECTS_LIMIT})')
    sys.exit(failed or total > ROOMS_LIMIT or objects > OBJECTS_LIMIT)


main()
