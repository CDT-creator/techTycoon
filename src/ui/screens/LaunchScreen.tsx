import { useGame } from '../../state/store';
import { Button, Empty } from '../kit';
import { LaunchDay } from '../launch';

/** The day a phone comes out: the reveal, the papers, and what it all comes to. */
export function LaunchScreen({ id }: { id: string }) {
  const product = useGame((s) => s.business?.products.find((p) => p.design === id));
  const design = useGame((s) => s.designs.find((d) => d.id === id));
  if (product && design) return <LaunchDay product={product} design={design} />;
  return (
    <div className="lab-gone">
      <Empty
        title="This phone has not come out"
        action={
          <Button onClick={() => useGame.setState({ stack: [{ name: 'home' }] })}>Go home</Button>
        }
      >
        The game may have gone back to a day before its launch.
      </Empty>
    </div>
  );
}
