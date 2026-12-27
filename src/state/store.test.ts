import { beforeEach, describe, expect, it } from 'vitest';
import { FakeDrawer } from './fakes';
import { openGame } from './store';

let game: ReturnType<typeof openGame>['useGame'];
const get = () => game.getState();
const first = () => get().designs[0]!;
const texts = () => get().diary.map((e) => e.text);

beforeEach(() => {
  game = openGame(new FakeDrawer()).useGame;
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
    get().lock(first().id);
    get().duplicate(first().id);
    expect(first()).toMatchObject({ name: 'Nightjar copy', stage: 'draft' });
    get().start({ ...first(), id: 'new', stage: 'locked' });
    expect(first().stage).toBe('draft');
  });
});

describe('the diary and undo', () => {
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
