import { useRef } from 'react';
import { sound } from '../../../audio';
import type { Company, PhoneDesign } from '../../../design/types';
import { TextField, Toggle } from '../../kit';
import { Idea } from './brandIdea';
import { LONGEST_PRINT, printIdeas } from './brandIdeas';

interface WordsProps {
  design: PhoneDesign;
  company: Company | null;
  change(fields: Partial<PhoneDesign['brand']>, group: string, note: string): void;
}

/** The company name beside the logo, and the small print under it. */
export function Words({ design, change, company }: WordsProps) {
  const { name, year, brand } = design;
  const turn = useRef(0);
  const write = (smallPrint: string) =>
    change({ smallPrint }, 'smallPrint', `Wrote the small print on ${name}`);
  return (
    <>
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
      <Idea
        label="Another line"
        onIdea={() => {
          const ideas = printIdeas(company, year);
          write(ideas[turn.current++ % ideas.length]!);
        }}
      >
        <TextField
          label="Small print"
          max={LONGEST_PRINT}
          value={brand.smallPrint}
          placeholder="At the foot of the back, very small"
          onChange={write}
        />
      </Idea>
    </>
  );
}
