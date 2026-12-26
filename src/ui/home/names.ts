/** Invented people. Say them aloud. */
export const founders = [
  'Polly Carbonate',
  'Otto Focus',
  'Bill O’Materials',
  'Mona Chrome',
  'Tess Tube',
  'Clara Tee',
  'Rae Dio',
  'Holly Gramm',
  'Dot Pitch',
  'Rhoda Mapp',
  'Mike Rofone',
  'Connie Nector',
  'Anna Logue',
  'Terry Byte',
  'Al Loy',
  'Ella Mental',
  'Phil Ament',
  'Meg A. Pixel',
  'Nan O’Metre',
  'Gerry Rigg',
  'Sol Dering',
  'Max Volume',
  'Justin Time',
  'Sandy Blaster',
];

/** Invented companies, short enough to print on a phone. */
export const companies = [
  'Kettle & Spark',
  'Left Pocket',
  'Loose Screw',
  'Moth & Lamp',
  'Quiet Kettle',
  'Rather Good',
  'Third Drawer',
  'Polite Robot',
  'Spare Fuse',
  'Odd Socks',
  'Mostly Working',
  'Tall Order',
  'Warm Plug',
  'Dear Future',
  'Wobbly Table',
  'Pocket Thunder',
  'Slow Toast',
  'Harbour Light',
  'Second Biscuit',
  'Small Hours',
  'Borrowed Ladder',
  'Plan & Hope',
  'Good Drawer',
  'Tin Whistle',
];

/** Moves through a list in a new order each time, without repeats until it runs out. */
export function shuffler(list: readonly string[], random = Math.random) {
  let left: string[] = [];
  const draw = (): string => {
    if (!left.length) left = [...list];
    return left.splice(Math.floor(random() * left.length), 1)[0]!;
  };
  return {
    /** `count` different names, none of them the one in use. */
    next(count: number, inUse = ''): string[] {
      const out: string[] = [];
      while (out.length < Math.min(count, list.length - 1)) {
        const name = draw();
        if (name !== inUse && !out.includes(name)) out.push(name);
      }
      return out;
    },
  };
}
