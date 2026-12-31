import { type CampaignId, type Job, outlookOf, priceNow } from '../../../business';
import { crowds } from '../../project/market/say';

/**
 * How many phones may be wanted, as the launch plan has it: at the price that was set, with the campaign that was
 * chosen there. Before one was chosen it counts with a medium one, and says so.
 */
export function forecastOf(job: Job, campaign: CampaignId | null) {
  const outlook = outlookOf(job);
  const price = priceNow(job, outlook);
  const loud = campaign ?? 'medium';
  const words = loud === 'none' ? 'no campaign' : `a ${loud} campaign`;
  return {
    phones: crowds(outlook.phones(price, loud)),
    at: campaign ? `at $${price} with ${words}` : `at $${price}, should you choose ${words}`,
  };
}
