"""Checks the finished pictures against the rules the lab relies on.

    python scripts/rooms/check.py

Text must be readable on every panel, the dark side of each room must be dark and even, and the
pictures must stay small enough to load at once.
"""

import re
import sys

import numpy as np

import kit
from render import SOURCE

TEXT = '#f5f1ea'
WEIGHTS = np.array([0.2126, 0.7152, 0.0722])


def contrast(one, other):
    high, low = sorted(
        (float(np.dot(kit.linear(c)[:3], WEIGHTS)) for c in (one, other)), reverse=True
    )
    return (high + 0.05) / (low + 0.05)


def luminance(path):
    screen = kit.load(str(path), 'Non-Color')[..., :3]
    light = np.where(screen <= 0.04045, screen / 12.92, ((screen + 0.055) / 1.055) ** 2.4)
    return light @ WEIGHTS


def main():
    table = (SOURCE / 'ui/lab/rooms.ts').read_text()
    colours = re.findall(r"^  (\w+): \{.*?panel: '(#\w{6})'.*?glow: '(#\w{6})'", table, re.M | re.S)
    failed = False
    total = 0
    print(f'{"room":10}{"KB":>6}{"text":>7}{"glow":>7}{"brightest in the dark side":>29}')
    for name, panel, glow in colours:
        path = SOURCE / f'assets/rooms/{name}.webp'
        size = path.stat().st_size / 1024
        total += size
        text_ratio, glow_ratio = contrast(TEXT, panel), contrast(glow, panel)
        good = text_ratio >= 7 and glow_ratio >= 4.5
        dark = ''
        if name != 'garage':  # The home screen has no dark side.
            light = luminance(path)
            brightest = float(np.percentile(light[:, int(light.shape[1] * 0.58) :], 99.9))
            good = good and brightest < 0.12
            dark = f'{brightest:.1%}'
        failed = failed or not good
        verdict = '' if good else '  FAILS'
        ratios = f'{text_ratio:7.1f}{glow_ratio:7.1f}'
        print(f'{name:10}{size:6.1f}{ratios}{dark:>29}{verdict}')
    objects = sum(p.stat().st_size for p in (SOURCE / 'assets/objects').glob('*.webp')) / 1024
    print(f'All rooms {total:.0f} KB (limit 450), all objects {objects:.0f} KB')
    sys.exit(failed or total > 450)


main()
