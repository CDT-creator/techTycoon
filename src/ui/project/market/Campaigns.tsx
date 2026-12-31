import type { CSSProperties } from 'react';
import { type CampaignId, campaigns, type Plan, whyLoud } from '../../../business';
import { sound } from '../../../audio';
import { usePeek } from '../../kit';
import { objects } from '../../lab/objects';
import { Answers } from '../Answers';
import { dollars } from '../costs';
import type { Choice } from '../useChoice';
import { gainOf } from './axis';
import { about, crowd } from './say';

/** What each of them is, in the words of somebody who has to pay for it. */
const WORDS: Record<CampaignId, { name: string; says: string }> = {
  none: { name: 'None', says: 'The shops know that it is there. That is all.' },
  small: { name: 'Small', says: 'Posters, and a page in the local paper.' },
  medium: { name: 'Medium', says: 'Radio, buses, and a stand in the shops.' },
  large: { name: 'Large', says: 'Television, every evening, until they hum it.' },
};
/** What a campaign is, and why it does more or less than usual for this phone. */
export function saysOf(id: CampaignId, { outlook }: Plan): string {
  const { group, worth, seen } = outlook;
  if (id === 'none') return WORDS.none.says;
  return whyLoud(group, !!worth.strong, seen.share) || WORDS[id].says;
}
/** How loud: the size of the megaphone. */
const SIZE: Record<CampaignId, number> = { none: 0.8, small: 0.62, medium: 0.8, large: 1 };

interface CampaignsProps {
  plan: Plan;
  choice: Choice<CampaignId>;
}

/** None and three campaigns, each with what it costs and what it should bring, before a dollar is spent. */
export function Campaigns({ plan, choice }: CampaignsProps) {
  return (
    <div className="market-groups market-loud">
      <p aria-hidden>
        <span>costs</span>
        <span>phones</span>
        <span>margin</span>
        <span>gain</span>
      </p>
      <Answers choice={choice} label="Campaigns">
        {campaigns.map((id) => (
          <Campaign key={id} id={id} plan={plan} choice={choice} />
        ))}
      </Answers>
    </div>
  );
}

/** Whether a sum, as it is written, is won or lost. */
const toneOf = (sum: string) =>
  sum === '$0' ? undefined : sum.startsWith('\u2212') ? 'bad' : 'good';

function Campaign({ id, plan, choice }: CampaignsProps & { id: CampaignId }) {
  const { cost, adds, margin, idle } = plan.campaigns[id];
  const gain = about(gainOf(plan, id));
  const pick = () => {
    sound('pick');
    choice.pick(id);
  };
  const { skipClick, ...rest } = usePeek(pick, id);
  const on = choice.picked === id;
  const none = id === 'none';
  return (
    <button
      type="button"
      role="radio"
      data-item
      className="market-group"
      aria-checked={on}
      data-shown={choice.shown === id || undefined}
      tabIndex={on || (none && !choice.picked) ? 0 : -1}
      {...rest}
      onClick={() => !skipClick?.() && pick()}
    >
      <span className="market-megaphone" style={{ '--size': SIZE[id] } as CSSProperties}>
        <img src={objects[none ? 'shop' : 'campaign']} alt="" />
      </span>
      <b>{WORDS[id].name}</b>
      <small>{idle ?? WORDS[id].says}</small>
      <span className="figure">{none ? 'Nothing' : dollars(cost)}</span>
      <span className="figure">{none ? '\u2013' : `+${crowd(adds)}`}</span>
      <span className="figure">{none ? '\u2013' : about(margin)}</span>
      <span className="figure" data-tone={toneOf(gain)}>
        {none ? '\u2013' : `${toneOf(gain) === 'good' ? '+' : ''}${gain}`}
      </span>
    </button>
  );
}
