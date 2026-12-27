import { Wrench } from 'lucide-react';
import { sound } from '../../../audio';
import { Button } from '../../kit';
import { usePeek } from '../../kit/peek';

/** A change to the design. One tap makes it. Resting a finger on it shows what it would do. */
export function TryButton({ label, run }: { label: string; run(): void }) {
  const { skipClick, ...peek } = usePeek(run);
  return (
    <Button
      size="s"
      icon={Wrench}
      {...peek}
      onClick={() => {
        if (skipClick?.()) return;
        sound('success');
        run();
      }}
    >
      {label}
    </Button>
  );
}
