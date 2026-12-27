import { describe, expect, it } from 'vitest';
import { compare, follow, readHead, seal, unseal } from './record';

describe('the history of a save', () => {
  const first = follow('a', 0, []);
  const second = follow('a', 0, [first]);

  it('knows which of two grew out of the other', () => {
    expect(compare(first, first)).toBe('same');
    expect(compare(second, first)).toBe('ours');
    expect(compare(first, follow('b', 0, [second]))).toBe('theirs');
  });

  it('knows when both were changed since they parted', () => {
    const there = follow('b', 0, [first]);
    const here = follow('c', 0, [first]);
    expect(compare(here, there)).toBe('both');
    const joined = follow('c', 0, [here, there]);
    expect(compare(joined, there)).toBe('ours');
    expect(compare(here, joined)).toBe('theirs');
  });

  it('knows two companies that never had anything in common', () => {
    expect(compare(first, follow('b', 0, []))).toBe('strangers');
  });

  it('remembers the latest visits when there have been many', () => {
    let last = follow('v0', 0, []);
    for (let i = 1; i < 200; i++) last = follow(`v${i}`, 0, [last]);
    expect(Object.keys(last.seen)).toHaveLength(50);
    expect(last.rev).toBe(200);
    expect(last.seen.v198).toBe(199);
  });
});

describe('a sealed record', () => {
  const head = { ...follow('a', 5, []), cleared: 0, dropped: [] };
  const text = seal(head, { name: 'Moth\nLamp' });

  it('opens again as it was', () => {
    const opened = unseal(text)!;
    expect(readHead(opened.head)).toEqual(head);
    expect(JSON.parse(opened.body)).toEqual({ name: 'Moth\nLamp' });
  });

  it('stays shut when any letter is different or missing', () => {
    for (let i = 0; i < text.length; i++) {
      expect(unseal(text.slice(0, i) + text.slice(i + 1)), `without letter ${i}`).toBeNull();
      expect(unseal(`${text.slice(0, i)}~${text.slice(i + 1)}`), `letter ${i}`).toBeNull();
    }
    for (const other of [null, '', 'x', '\n\n', '{}']) expect(unseal(other)).toBeNull();
  });
});
