import { sound } from '../../../audio';
import { Button } from '../../kit';
import type { Film } from '../useFilm';

/** While a film runs its foot is a way past it, as a tap on the product is. */
export function Skip({ film }: { film: Film }) {
  return (
    <Button
      wide
      onClick={() => {
        sound('tap');
        film.skip();
      }}
    >
      Go on
    </Button>
  );
}
