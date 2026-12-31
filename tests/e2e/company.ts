import type { Page } from '@playwright/test';
import type { StopId, TroubleId } from '../../src/business';
import { answerOnce, type Game, untilStop } from '../../src/business/testing/play';
import { middle, seedWhere } from '../../src/business/testing/phones';
import { troubleOf } from '../../src/business/work/troubles';
import type { Claim, Company } from '../../src/design/types';
import { FakeDrawer } from '../../src/state/fakes';
import { openGame } from '../../src/state/store';

/**
 * Companies that have come a part of the way. They are played by the rules of the game before the page opens, and
 * lie in the browser's storage like any other save.
 */
const COMPANY: Company = { founder: 'Ada', name: 'Northwind', logo: 'orbit', colour: '#f2663c' };

/** A question of the phone on the bench, a line on a box that somebody doubts, or the evening of a launch. */
type Moment = StopId | 'claim' | 'launch';
interface Past {
  claims?: Claim[];
  /** Decides who and what is drawn by lot, for a test that needs its luck. */
  seed?: number;
  /** What is wrong with the prototype of the last phone, for a test that is about that. */
  trouble?: TroubleId;
  /** How many phones it makes. The moment belongs to the last of them. */
  phones?: 1 | 2;
}

/** A company of 2007 at that moment, as the browser keeps it. */
export function savedAt(
  at: Moment,
  { claims, seed, trouble, phones = 1 }: Past = {},
): [string, string][] {
  const drawer = new FakeDrawer();
  const { useGame } = openGame(drawer);
  const game = useGame.getState;
  game().found(COMPANY);
  game().openBusiness(2007);
  if (seed) useGame.setState({ business: { ...game().business!, seed } });
  for (let nth = 1; nth <= phones; nth++) {
    const { id: _id, createdAt: _made, updatedAt: _seen, ...phone } = middle(2007);
    const box = claims ? { ...phone.box, claims } : phone.box;
    const name = ['Model One', 'Model Two'][nth - 1]!;
    const id = game().start({ ...phone, box, name, stage: 'draft' });
    game().lock(id);
    game().develop(id);
    if (trouble) {
      const design = game().designs.find((d) => d.id === id)!;
      const lucky = seedWhere((s) => troubleOf(design, s)?.found.kind.id === trouble);
      useGame.setState({ business: { ...game().business!, seed: lucky } });
    }
    const play: Game = { business: game().business!, designs: game().designs, happenings: [] };
    const { business, designs } = playedTo(play, nth === phones ? at : 'launch', id);
    // The evening of an earlier phone is over by the time the next one is drawn.
    useGame.setState({ business: nth === phones ? business : putAway(business), designs });
  }
  useGame.setState({ stack: [{ name: 'home' }] });
  game().saveNow();
  return [...drawer.kept];
}

type Played = Game['business'];
const putAway = (business: Played): Played => ({ ...business, showing: business.showing.slice(1) });
const isAt = ({ project, showing: [first] }: Played, at: Moment, id: string) =>
  at === 'claim' || at === 'launch'
    ? first?.kind === at && first.design === id
    : project?.waits === at;

/** On through the days and the questions until that moment. Whatever else is shown is put away. */
function playedTo(game: Game, at: Moment, id: string): Game {
  let play = untilStop(game);
  for (let i = 0; i < 60 && !isAt(play.business, at, id); i++) {
    const { business } = play;
    play = untilStop(
      business.showing.length ? { ...play, business: putAway(business) } : answerOnce(play),
    );
  }
  if (!isAt(play.business, at, id)) throw new Error(`The company never came to “${at}”`);
  return play;
}

/** Opens the game with what was kept, and presses the large button of the garage. */
export async function openWith(page: Page, kept: [string, string][]) {
  await page.addInitScript((records) => {
    if (!localStorage.length) for (const [key, text] of records) localStorage.setItem(key, text);
  }, kept);
  await page.goto('/');
  await page.locator('.garage-main').tap();
}
