import { FlaskConical } from 'lucide-react';
import { Button, SectionHeading } from '../kit';
import { openDevPanel } from './open';

/** The line in the settings that opens dev mode. */
export default function Entry() {
  return (
    <section>
      <SectionHeading title="For the maker" hint="Not in the version for the shops." />
      <Button icon={FlaskConical} wide onClick={openDevPanel}>
        Dev mode
      </Button>
    </section>
  );
}
