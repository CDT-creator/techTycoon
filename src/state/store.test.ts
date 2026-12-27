import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeDrawer } from './fakes';
import { openGame } from './store';

let game: ReturnType<typeof openGame>['useGame'];
const touch = { began: 0, ended: 0 };
const get = () => game.getState();
const first = () => get().designs[0]!;
const texts = () => get().diary.map((e) => e.text);

beforeEach(() => {
  Object.assign(touch, { began: 0, ended: 0 });
  game = openGame(new FakeDrawer(), touch).useGame;
  get().found({ founder: 'Zoë', name: 'Moth & Lamp', logo: 'orbit', colour: '#f2663c' });
  get().start({ name: 'Nightjar' });
});

describe('signing a design off', () => {
  it('locks it, notes it and keeps a copy', () => {
    get().lock(first().id);
    expect(first().stage).toBe('locked');
    expect(texts()[0]).toBe('Signed off the design of Nightjar');
    expect(get().slots[0]!.copies.map((c) => c.name)).toEqual(['Signed off Nightjar']);
    const { diary } = get();
    get().lock(first().id);
    expect(get().diary).toBe(diary);
  });

  it('keeps the line that was drawn and the day, until something is changed', () => {
    const { id } = first();
    get().lock(id, 'ink');
    const { signedAt } = first();
    expect(first()).toMatchObject({ signature: 'ink', signedAt: first().updatedAt });
    vi.spyOn(Date, 'now').mockReturnValue(signedAt! + 86_400_000);
    get().edit(id, (d) => ({ ...d, box: { ...d.box, style: 'drawer' } }));
    expect(first()).toMatchObject({ signature: 'ink', signedAt });
    get().edit(id, (d) => ({ ...d, tagline: 'Hello' }));
    expect(first()).not.toHaveProperty('signature');
    expect(first()).not.toHaveProperty('signedAt');
    get().undo();
    expect(first()).toMatchObject({ stage: 'locked', signature: 'ink', signedAt });
    get().unlock(id);
    expect(first()).not.toHaveProperty('signature');
  });

  it('becomes a draft again when it is changed, and says so once', () => {
    const { id } = first();
    get().lock(id);
    get().edit(id, (d) => ({ ...d, tagline: 'Hello' }), 'tagline', 'Wrote a line for Nightjar');
    expect(first()).toMatchObject({ stage: 'draft', tagline: 'Hello' });
    expect(texts().slice(0, 2)).toEqual([
      'Wrote a line for Nightjar',
      'Reopened the design of Nightjar',
    ]);
    expect(texts()).not.toContain('Signed off the design of Nightjar');
    // Back to exactly what was signed.
    get().undo();
    expect(first()).toMatchObject({ stage: 'locked', tagline: '' });
  });

  it('stays signed while only its box, its buyers or the wall behind it change', () => {
    const { id } = first();
    get().lock(id);
    get().edit(
      id,
      (d) => ({ ...d, box: { ...d.box, style: 'drawer' } }),
      'box',
      'Gave it a drawer',
    );
    get().edit(id, (d) => ({ ...d, aim: 'business', backdrop: '#101010' }));
    expect(first()).toMatchObject({ stage: 'locked', aim: 'business', box: { style: 'drawer' } });
    expect(texts()).not.toContain('Reopened the design of Nightjar');
    get().edit(id, (d) => ({ ...d, body: { ...d.body, width: 70 } }));
    expect(first().stage).toBe('draft');
  });

  it('stays locked when an edit changes nothing', () => {
    get().lock(first().id);
    get().edit(first().id, (d) => d);
    expect(first().stage).toBe('locked');
  });

  it('can be reopened without a change', () => {
    get().lock(first().id);
    get().unlock(first().id);
    expect(first().stage).toBe('draft');
    expect(texts()[0]).toBe('Reopened the design of Nightjar');
  });

  it('is not undone by accident', () => {
    get().edit(first().id, (d) => ({ ...d, tagline: 'Hello' }));
    get().lock(first().id);
    get().undo();
    expect(first()).toMatchObject({ stage: 'locked', tagline: 'Hello' });
  });

  it('does not carry over to copies', () => {
    get().lock(first().id, 'ink');
    const signed = first();
    get().duplicate(signed.id);
    expect(first()).toMatchObject({ name: 'Nightjar 2', stage: 'draft' });
    expect(first()).not.toHaveProperty('signature');
    get().start({ ...signed, id: 'new' });
    expect(first().stage).toBe('draft');
    expect(first()).not.toHaveProperty('signature');
  });
});

afterEach(() => vi.restoreAllMocks());

describe('one touch', () => {
  const START = 1_700_000_000_000;
  /** Changes the width, so many milliseconds after the start. */
  const widen = (after: number, width: number, group = 'dial.width') => {
    vi.spyOn(Date, 'now').mockReturnValue(START + after);
    get().edit(first().id, (d) => ({ ...d, body: { ...d.body, width } }), group);
  };
  const press = (after: number) => Object.assign(touch, { began: START + after, ended: Infinity });
  const lift = (after: number) => (touch.ended = START + after);
  const steps = () => get().past.length;

  it('is one step, however long the finger rests on the way', () => {
    press(0);
    widen(10, 71);
    widen(9000, 72);
    lift(20_000);
    // The last change may arrive just after the finger has gone.
    widen(20_010, 73);
    expect(steps()).toBe(1);
    get().undo();
    expect(first().body.width).toBe(72);
  });

  it('is a step of its own when it comes later, or touches something else', () => {
    press(0);
    widen(10, 71);
    lift(20);
    press(3000);
    widen(3010, 73);
    expect(steps()).toBe(2);
    widen(3020, 74, 'dial.height');
    expect(steps()).toBe(3);
  });

  it('joins quick taps on the same thing', () => {
    widen(0, 71);
    widen(400, 73);
    widen(800, 74);
    expect(steps()).toBe(1);
    widen(1900, 75);
    expect(steps()).toBe(2);
  });
});

describe('the diary and undo', () => {
  it('waits while the player is at home, and starts afresh with another phone', () => {
    const { id } = first();
    get().edit(id, (d) => ({ ...d, tagline: 'Hello' }));
    get().back();
    get().go({ name: 'design', id });
    expect(get().past).toHaveLength(1);
    get().go({ name: 'device', id: 'another' });
    expect(get().past).toEqual([]);
  });

  const paint = (colour: `#${string}`, note: string) =>
    get().edit(first().id, (d) => ({ ...d, back: { ...d.back, colour } }), 'back', note);

  it('forgets what was undone, and remembers it again', () => {
    get().lock(first().id);
    const before = get().diary;
    get().edit(first().id, (d) => ({ ...d, tagline: 'Hello' }), 'tagline', 'Wrote a line');
    const after = get().diary;
    get().undo();
    expect(get().diary).toEqual(before);
    get().redo();
    expect(get().diary).toEqual(after);
    get().undo();
    expect(texts()[0]).toBe('Signed off the design of Nightjar');
  });

  it('takes back a whole slide in one go, and brings back the line it replaced', () => {
    paint('#111111', 'Painted it black');
    get().edit(first().id, (d) => ({ ...d, tagline: 'Hello' }));
    paint('#222222', 'Painted it grey');
    paint('#333333', 'Painted it light grey');
    expect(texts()).toContain('Painted it light grey');
    expect(texts()).not.toContain('Painted it black');
    get().undo();
    expect(first().back.colour).toBe('#111111');
    expect(texts()).toContain('Painted it black');
    expect(texts()).not.toContain('Painted it grey');
    expect(texts()).not.toContain('Painted it light grey');
  });

  it('keeps what was written about other things in between', () => {
    paint('#111111', 'Painted it black');
    get().setCompany({ name: 'Moth' });
    get().undo();
    expect(texts()).toContain('Renamed Moth & Lamp to Moth');
    expect(texts()).not.toContain('Painted it black');
  });
});

describe('removing a phone', () => {
  it('drops its screens, wherever they are in the stack', () => {
    const gone = first().id;
    get().start({ name: 'Second' });
    const other = first().id;
    game.setState({
      stack: [
        { name: 'home' },
        { name: 'device', id: gone },
        { name: 'compare', ids: [gone, other] },
        { name: 'compare', ids: [gone] },
        { name: 'design', id: other },
        { name: 'box', id: gone },
      ],
    });
    get().remove(gone);
    expect(get().stack).toEqual([
      { name: 'home' },
      { name: 'compare', ids: [other] },
      { name: 'design', id: other },
    ]);
  });

  it('always leaves a screen to be on', () => {
    game.setState({ stack: [{ name: 'design', id: first().id }] });
    get().remove(first().id);
    expect(get().stack).toEqual([{ name: 'home' }]);
  });

  it('forgets its undo steps, and can be taken back', () => {
    const phone = first();
    get().edit(phone.id, (d) => ({ ...d, tagline: 'Hello' }));
    get().remove(phone.id);
    expect(get().past).toEqual([]);
    get().restore(phone);
    expect(first()).toEqual(phone);
    expect(get().slots[0]!.copies.map((c) => c.name)).toEqual(['Before scrapping Nightjar']);
  });
});

describe('the company', () => {
  it('can be changed, and only a new name is worth a note', () => {
    const before = texts().length;
    get().setCompany({ colour: '#2244aa' });
    expect(get().company).toMatchObject({ name: 'Moth & Lamp', colour: '#2244aa' });
    expect(texts()).toHaveLength(before);
    get().setCompany({ name: 'Moth' });
    expect(texts()[0]).toBe('Renamed Moth & Lamp to Moth');
    const { company } = get();
    get().setCompany({ name: 'Moth' });
    expect(get().company).toBe(company);
  });
});
