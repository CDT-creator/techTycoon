import { Dices } from 'lucide-react';
import { useRef } from 'react';
import { sound } from '../../../../audio';
import type { Company } from '../../../../design/types';
import { Button, TextField, Toggle } from '../../../kit';
import type { LogoPageProps } from './LogoColour';

const LONGEST = 80;

/** Lines for the foot of the back, for when nothing comes to mind. */
const linesFor = (company: Company, year: number) => [
  `Designed by ${company.name}. Dropped by you.`,
  'No user serviceable parts inside. Several interesting ones.',
  `Made in small numbers, ${year}`,
  `If found, please ring ${company.founder}`,
  'Do not open. We mean it this time.',
  'Assembled with care on a Tuesday',
  `Model A1 ${company.name} ${year}`,
];

/** The company name beside the logo and the small print under it. */
export function Words({ design, change, company }: LogoPageProps & { company: Company | null }) {
  const { name, year, brand } = design;
  const turn = useRef(0);
  const write = (smallPrint: string) =>
    change({ smallPrint }, 'smallPrint', `Wrote the small print on ${name}`);
  return (
    <div className="design-stack">
      {company && (
        <Toggle
          label="Company name"
          hint={`Writes ${company.name} next to the logo.`}
          checked={brand.wordmark}
          onChange={(wordmark) => {
            sound('tap');
            const note = `${wordmark ? 'Put the company name on' : 'Took the company name off'} ${name}`;
            change({ wordmark }, 'wordmark', note);
          }}
        />
      )}
      <TextField
        label="Small print"
        rows={2}
        max={LONGEST}
        value={brand.smallPrint}
        placeholder="At the foot of the back, very small"
        onChange={write}
      />
      {company && (
        <Button
          icon={Dices}
          onClick={() => {
            sound('tap');
            const lines = linesFor(company, year);
            write(lines[turn.current++ % lines.length]!.slice(0, LONGEST));
          }}
        >
          Suggest a line
        </Button>
      )}
    </div>
  );
}
