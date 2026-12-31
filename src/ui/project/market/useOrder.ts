import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  type CampaignId,
  type Job,
  LEAST_ORDER,
  largestOrder,
  orderAt,
  planOf,
  suitingOrder,
} from '../../../business';
import { snapTo } from '../../kit/format';
import { useChoice } from '../useChoice';
import { axisOf } from './axis';
import { billAfter } from './bill';

/** What has been tried for each phone, for coming back from the price or from the garage. */
interface Left {
  step: 'loud' | 'many';
  campaign: CampaignId | null;
  /** Null while the order follows the forecast by itself. */
  units: number | null;
  /** The largest number that was typed. The ruler reaches as far, and stays so while it is dragged back. */
  typed: number;
}
const leftIn = new Map<string, Left>();
/** The campaign that was chosen for a phone, if one was. */
export const campaignFor = (id: string) => leftIn.get(id)?.campaign ?? null;
const FRESH: Left = { step: 'loud', campaign: null, units: null, typed: 0 };

/** The plan as it is being made: its campaign, its order, and what they come to. */
export function useOrder(job: Job) {
  const { id } = job.design;
  const [left, setLeft] = useState(() => leftIn.get(id) ?? FRESH);
  useEffect(() => void leftIn.set(id, left), [id, left]);
  const change = useCallback((to: Partial<Left>) => setLeft((l) => ({ ...l, ...to })), []);
  const choice = useChoice<CampaignId>(left.campaign);
  useEffect(() => change({ campaign: choice.picked }), [change, choice.picked]);

  const plan = useMemo(() => planOf(job), [job]);
  const campaign = choice.shown ?? 'none';
  const picked = choice.picked ?? 'none';
  const largest = largestOrder(plan, campaign);
  // Until somebody moves it, the order stands in the middle of the forecast. It never passes the money there is.
  const orderWith = useCallback(
    (loud: CampaignId) => {
      const wanted = left.units ?? suitingOrder(plan, loud);
      return orderAt(plan, Math.max(LEAST_ORDER, Math.min(wanted, largestOrder(plan, loud))), loud);
    },
    [plan, left.units],
  );
  const order = useMemo(() => orderWith(campaign), [orderWith, campaign]);
  const axis = useMemo(() => axisOf(plan, left.typed), [plan, left.typed]);
  const type = (n: number) => {
    const units = snapTo(Math.round(n), LEAST_ORDER, Math.max(LEAST_ORDER, largest), 1);
    change({ units, typed: units });
  };
  return {
    plan,
    choice,
    campaign,
    loud: plan.campaigns[campaign],
    order,
    largest,
    axis,
    bill: billAfter(plan, order, plan.campaigns[campaign].cost),
    /** Set while another campaign than the one that was tapped is tried. */
    was:
      campaign === picked
        ? undefined
        : { left: orderWith(picked).cashAfter, phones: plan.campaigns[picked].phones.middle },
    many: left.step === 'many',
    /** Whether somebody has moved the order away from the forecast. */
    moved: left.units !== null,
    goTo: (step: Left['step']) => change({ step }),
    set: (units: number) => change({ units }),
    type,
    reset: () => change({ units: null, typed: 0 }),
  };
}
