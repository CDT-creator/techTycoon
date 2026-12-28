import { describe, expect, it } from 'vitest';
import { beginnings, headlines, sayings, sentences } from '../testing/sayings';
import { holesIn } from './grammar';
import type { Bank } from './voice';

/** Things the game does not have, words it does not use, and jokes that hold only in some years. */
const NOT_HERE =
  /research|\bpatch|\bstaff|office level|contract|award|patent|\bupdate|selfie|stream|\bapp\b/i;
const HYPE = /!|amazing|awesome|revolution|game.?chang|unleash|seamless|stunning|incredible/i;

describe('the sentences of the reviewers', () => {
  it('open in at least eight ways for every paper and every kind of score', () => {
    for (const [paper, { headlines: heads, openings }] of Object.entries(beginnings))
      for (const banks of [heads, openings])
        for (const [band, bank] of Object.entries<Bank>({ ...banks }))
          expect(bank.length, `${paper} ${band}`).toBeGreaterThanOrEqual(8);
  });

  it('are written once each, and there are many of them', () => {
    expect(new Set(sayings).size).toBe(sayings.length);
    expect(sayings.length).toBeGreaterThan(600);
  });

  it('are sentences, and the headlines are not', () => {
    for (const text of sentences) {
      expect(text).toMatch(/^([A-Z“$]|\{[A-Z])/);
      // A bug and the end of a quotation bring a full stop of their own.
      expect(text).toMatch(/([.?]|\{[Bb]ug2?\})$/);
    }
    for (const text of headlines) {
      expect(text).toMatch(/^([A-Z$]|\{[A-Z])/);
      expect(text).not.toMatch(/\.$/);
      expect(text.length, text).toBeLessThanOrEqual(44);
    }
  });

  it('are plain, and speak of nothing that is not in the game', () => {
    for (const text of sayings) {
      expect(text).not.toMatch(HYPE);
      expect(text).not.toMatch(NOT_HERE);
      expect(text).not.toMatch(/["—–]| {2}|\s[.,]/);
      expect(text).not.toMatch(/(^|[^‘\w])'|\w'\w/);
      // Hours, dates and counts come out of the phone. A figure written by hand could be wrong.
      expect(text.replace(/\{\w+\}/g, '')).not.toMatch(/\d/);
    }
  });

  it('call for a word with a capital only where a sentence begins', () => {
    for (const text of sayings)
      for (const [, before, hole] of text.matchAll(/(^|.{2})\{([A-Z]\w*)\}/g))
        expect(before, `${text} ${hole}`).toMatch(/^$|[.?:,“] ?$|“$/);
    expect(holesIn('{Name} costs {price}.')).toEqual(['Name', 'price']);
  });
});
