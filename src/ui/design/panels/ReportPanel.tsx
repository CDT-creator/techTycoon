import { memo } from 'react';
import { figuresOf } from '../figures';
import type { SectionProps } from '../sectionIds';
import { Costs } from './report/Costs';
import { Fixes } from './report/Fixes';
import { Packing } from './report/Packing';
import { Scores } from './report/Scores';
import { Usual } from './report/Usual';
import { Verdict } from './report/Verdict';

/** The analysis: how good it is and why, what to fix, what it costs and how full it is. */
export const ReportPanel = memo(function ReportPanel({ design, edit, open }: SectionProps) {
  const figures = figuresOf(design);
  return (
    <>
      <Verdict design={design} figures={figures} />
      <Fixes problems={figures.problems} name={design.name} edit={edit} open={open} />
      <Scores scores={figures.scores} />
      <Costs cost={figures.cost} open={open} />
      <Packing body={design.body} space={figures.space} />
      <Usual design={design} figures={figures} />
    </>
  );
});
