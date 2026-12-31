import { dateText, today } from '../../../business';
import { useGame } from '../../../state/store';
import { greeting } from '../recap';

/** A word for whoever comes in while nothing hangs on the wall yet. */
export function Hello() {
  const founder = useGame((s) => s.company?.founder ?? '');
  const designs = useGame((s) => s.designs.length);
  const business = useGame((s) => s.business!);
  const running = useGame((s) => s.running);
  const date = dateText(today(business));
  return (
    <header className="garage-hello">
      <h1>{greeting(founder, Date.now())}</h1>
      <p>
        {designs
          ? running
            ? `It is ${date}, and the days are going by.`
            : `It is ${date}, and time stands still until you let it go.`
          : `${date}. The bench is clear, the lamps are on and the rent is paid until the end of the month.`}
      </p>
    </header>
  );
}
