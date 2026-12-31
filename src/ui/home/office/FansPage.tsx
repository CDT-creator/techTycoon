import { reachOf, shareOf, yearToday } from '../../../business';
import { useGame } from '../../../state/store';
import { Dialog } from '../../kit';
import { type ObjectId, objects } from '../../lab/objects';
import { openPage } from '../garage/go';
import './office.css';

const count = (n: number) => n.toLocaleString('en-GB');
const share = (part: number) => `${(part * 100).toFixed(1)}%`;

/** The people who follow the company: how many there are, what they do, and which phone won them. */
export function FansPage({ onClose }: { onClose(): void }) {
  const business = useGame((s) => s.business!);
  const designs = useGame((s) => s.designs);
  const { fans, products, lastScore } = business;
  // Every fan brings somebody along, so half of whom they reach are fans themselves.
  const reached = reachOf(business, 'everyday', yearToday(business), 'none').fans;
  const facts: [picture: ObjectId, value: string, label: string][] = [
    ['fans', count(fans), fans === 1 ? 'fan follows you' : 'fans follow you'],
    [
      'campaign',
      count(reached),
      fans && !reached
        ? 'of them look for a phone now. Whoever bought one within half a year is happy with it.'
        : 'people would hear of a new phone from them. A fan looks for one about every nine months, and talks somebody into another. Every month 2 in 100 move on.',
    ],
    [
      'shop',
      share(shareOf(business, yearToday(business))),
      lastScore === null
        ? 'of the shelves in the shops. That is what a new name gets.'
        : `of the shelves in the shops, after the ${lastScore.toFixed(1)} of your last phone.`,
    ],
  ];
  const won = products.toReversed().flatMap((product) => {
    const design = designs.find((d) => d.id === product.design);
    return design ? [{ product, design }] : [];
  });
  return (
    <Dialog open title="Fans" onClose={onClose}>
      <div className="office">
        <ul className="office-facts">
          {facts.map(([picture, value, label]) => (
            <li key={picture}>
              <img src={objects[picture]} alt="" />
              <b className="figure">{value}</b>
              <span>{label}</span>
            </li>
          ))}
        </ul>
        <section className="office-page">
          <h3>Who won them</h3>
          {won.length ? (
            <ul className="office-won">
              {won.map(({ product, design }) => (
                <li key={design.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      openPage(design);
                    }}
                  >
                    <b dir="auto">{design.name}</b>
                    <span className="figure">{product.score.toFixed(1)} from the reviewers</span>
                    <span className="figure" data-tone={product.tally.fans < 0 ? 'bad' : 'good'}>
                      {product.tally.fans > 0 ? '+' : ''}
                      {count(product.tally.fans).replace('-', '\u2212')}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="k-hint">
              Nobody yet. Fans come with phones that people are glad to have bought: a score above 4
              wins some, and every point more wins as many again. Below 4 they leave.
            </p>
          )}
        </section>
      </div>
    </Dialog>
  );
}
