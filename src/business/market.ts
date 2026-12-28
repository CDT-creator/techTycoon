import { marketOf, peopleIn } from '../design/buyers';
import type { BuyerId } from '../design/types';
import { FIRST_YEAR, LAST_YEAR } from '../design/years';
import { onLine } from './rounding';
import { soldBy, wantedIn, weeksFor } from './sale/week';
import type { Business, CampaignId, Product } from './types';

/** Share of the shelves that shops give a brand nobody has heard of, in 2007. */
const NEW_BRAND = 0.05;
/** The score that keeps a brand's share as it was. */
const SOUND = 7;
/** Phones that every fan is good for: one for the fan, one for somebody the fan talks to. */
const PER_FAN = 2;
/** Days in which nobody who has just bought a phone looks for another. */
const HAPPY = 182;
/**
 * Share of the shelves lost for every day after the launch that was planned. Shops had cleared a
 * place, and somebody else fills it. A phone that is early finds a little more room.
 */
const LATE = 0.008;

/**
 * The share a new brand gets in a year. The market grows and there are more brands to choose
 * from, so the first crowd that hears of it stays about as large, whenever it opens.
 */
export const newShare = (year: number) => (NEW_BRAND * peopleIn(FIRST_YEAR)) / peopleIn(year);

/** How ready a group is to try a name it does not know, and why. */
const OPENNESS: Record<BuyerId, { why: string; at(year: number): number }> = {
  students: {
    why: 'Students will try anything once, a new name as well.',
    at: (year) =>
      onLine(year, [
        [FIRST_YEAR, 2.5],
        [LAST_YEAR, 1.7],
      ]),
  },
  everyday: { why: 'Everyday buyers look at what the shop puts in front of them.', at: () => 1 },
  creators: { why: 'Creators read about a phone before they see it.', at: () => 1 },
  power: { why: 'Power users give anybody a chance, and then measure.', at: () => 1 },
  business: {
    why: 'Firms buy the names they know. Later their people bring what they like.',
    at: (year) =>
      Math.min(
        1,
        onLine(year, [
          [FIRST_YEAR, 0.6],
          [2014, 1],
        ]),
      ),
  },
};
export const opennessOf = (group: BuyerId, year: number) => OPENNESS[group].at(year);
export const whyOpen = (group: BuyerId) => OPENNESS[group].why;

/** How many more people a campaign reaches. */
export const CAMPAIGN_REACH: Record<CampaignId, number> = {
  none: 0,
  small: 0.1,
  medium: 0.2,
  large: 0.3,
};

type Brand = Pick<
  Business,
  'opened' | 'day' | 'fans' | 'lastScore' | 'products' | 'project' | 'mistrust'
>;

/** Share of its place that a brand loses in the shops while they mistrust its boxes. */
const MISTRUST = 0.12;

/** The share of all shelves this company gets: what it began with, by the score of its last phone. */
export const shareOf = ({
  opened,
  lastScore,
  mistrust,
}: Pick<Brand, 'opened' | 'lastScore' | 'mistrust'>) =>
  newShare(opened) * ((lastScore ?? SOUND) / SOUND) * (1 - MISTRUST * (mistrust?.weight ?? 0));

/**
 * Phones for the same people that the company still has in the shops, as far as they would sell
 * after the new one is out. A maker who brings out one phone after another for the same buyers
 * takes them from himself.
 */
function ownStillWanted({ products, project, day }: Brand, group: BuyerId): number {
  const from = project?.stops.launch ?? day;
  const ahead = (p: Product) => {
    const past = Math.max(p.tally.weeks.length, Math.ceil((from - p.launched) / 7));
    let wanted = 0;
    for (let week = past + 1; week <= weeksFor(p.score); week++) wanted += wantedIn(week, p);
    return Math.min(wanted, p.made + (p.coming?.units ?? 0) - soldBy(p.tally));
  };
  return products
    .filter((p) => p.closed === null && p.group === group)
    .reduce((sum, p) => sum + ahead(p), 0);
}

/** Fans who have had their phone for a while. The others are happy with the one they have. */
function readyFans({ fans, products, project, day }: Brand): number {
  const from = (project?.stops.launch ?? day) - HAPPY;
  const happy = products
    .filter((p) => p.launched > from)
    .reduce((sum, p) => sum + Math.max(0, p.tally.fans), 0);
  return Math.max(0, fans - happy);
}

/** However loud and however loved a maker is, others are in the shops too. */
const MOST_OF_A_GROUP = 0.4;

/** People of a group who will see the phone in the sixteen weeks after its launch, by where from. */
export interface Reach {
  /** Everybody in the group who buys a phone in that time. */
  people: number;
  /** Share of them that the shops put it in front of. */
  share: number;
  shops: number;
  /** Lost with every day it is later than planned, or won when it is early. */
  late: number;
  campaign: number;
  /** Fans, and those they talk to. Whoever bought a phone within half a year does not count. */
  fans: number;
  /** People who will still buy an older phone of this company instead. */
  own: number;
  /** All of them without those, but never more than two in five of the group. */
  total: number;
}
export function reachOf(brand: Brand, group: BuyerId, year: number, campaign: CampaignId): Reach {
  const { people } = marketOf(group, year);
  const share = shareOf(brand) * opennessOf(group, year);
  const shops = people * share;
  const { project } = brand;
  const late = project ? shops * LATE * (project.promised - project.stops.launch) : 0;
  const extra = (shops + late) * CAMPAIGN_REACH[campaign];
  const fans = readyFans(brand) * PER_FAN;
  const own = ownStillWanted(brand, group);
  const total = Math.min(people * MOST_OF_A_GROUP, Math.max(0, shops + late + extra + fans - own));
  return { people, share, shops, late, campaign: extra, fans, own, total };
}
