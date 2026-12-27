import { ArrowRight, Package, Plus } from 'lucide-react';
import { sound } from '../../../audio';
import type { PhoneDesign } from '../../../design/types';
import { useGame } from '../../../state/store';
import { offerNewPhone, takeHome } from '../../home/starting';
import { Button } from '../../kit';
import { SignedPaper } from './Paper';

/** Signed and sealed, and three ways to go on from here. */
export function Signed({ design }: { design: PhoneDesign }) {
  const { id, name } = design;
  return (
    <>
      <SignedPaper design={design} />
      <div className="sign-keys">
        <Button
          kind="primary"
          iconEnd={ArrowRight}
          onClick={() => {
            sound('open');
            takeHome(id);
          }}
        >
          Take it to the garage
        </Button>
        <Button
          icon={Package}
          onClick={() => {
            sound('open');
            useGame.getState().go({ name: 'box', id });
          }}
        >
          Design its box
        </Button>
        <Button
          icon={Plus}
          onClick={() => {
            sound('open');
            offerNewPhone();
          }}
        >
          Start the next phone
        </Button>
      </div>
      <div className="flight-says">
        <h3>{name} is signed off</h3>
        <p>
          The design is locked. Development, testing and the launch arrive with the next step of the
          game, and will start from this sheet.
        </p>
        <p>
          Changing anything opens it again, and then it needs a new signature.{' '}
          <button
            type="button"
            className="flight-link"
            onClick={() => {
              sound('open');
              useGame.getState().unlock(id);
            }}
          >
            Reopen the design
          </button>
        </p>
      </div>
    </>
  );
}
