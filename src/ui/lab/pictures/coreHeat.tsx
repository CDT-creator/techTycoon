import type { Cooling } from '../../../design/catalog/types';
import type { PhoneDesign } from '../../../design/types';
import { CoolingPicture } from '../../design/pictures/parts';

interface HeatProps {
  cooling: Cooling;
  /** Degrees Celsius at the back after half an hour of games. */
  skin: number;
  body: PhoneDesign['body'];
}

/** This phone through a heat camera, with the reading such cameras print in the corner. */
export function HeatPicture({ cooling, skin, body }: HeatProps) {
  return (
    <span className="core-heat">
      <CoolingPicture cooling={cooling} skin={skin} body={body} />
      <b className="figure">{Math.round(Math.round(skin * 10) / 10)}°</b>
    </span>
  );
}
