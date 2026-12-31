import { useMemo } from 'react';
import { called, gainOf, jobOf, type Proof } from '../../../business';
import type { PhoneDesign } from '../../../design/types';
import { useGame } from '../../../state/store';
import { objects } from '../../lab/objects';
import { campaignFor } from '../../project/market/useOrder';
import { forecastOf } from './forecast';
import { percent } from './gains';

/** What the lines come to: more buyers, and the forecast as the launch plan has it. */
export function ClaimSums({ design, proofs }: { design: PhoneDesign; proofs: readonly Proof[] }) {
  const uneasy = proofs.some((proof) => proof !== 'proved');
  const forecast = useForecast(design);
  return (
    <ul className="claims-sums" aria-label="What the lines come to">
      <li>
        <img src={objects.fans} alt="" />
        <span>
          <b className="figure">+{percent(gainOf(design, design.aim))}</b>
          <i>more {called(design.aim)} pick it up</i>
        </span>
      </li>
      {forecast && (
        <li data-uneasy={uneasy || undefined}>
          <img src={objects.forecast} alt="" />
          <span>
            <b className="figure">{forecast.phones}</b>
            <i>
              phones {forecast.at}
              {uneasy && '. Few, if somebody doubts it'}
            </i>
          </span>
        </li>
      )}
    </ul>
  );
}

/** The forecast, once the phone has come as far as the lab and until it is ordered. */
function useForecast(design: PhoneDesign) {
  const business = useGame((s) => s.business);
  const designs = useGame((s) => s.designs);
  const campaign = campaignFor(design.id);
  return useMemo(() => {
    const job = jobOf(business, designs);
    if (job?.design.id !== design.id || !job.project.rounds || job.project.order) return null;
    return forecastOf(job, campaign);
  }, [business, designs, design.id, campaign]);
}
