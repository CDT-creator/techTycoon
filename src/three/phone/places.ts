import { Vector3 } from 'three';
import { cameraLayout, edgeLayout, type EdgeKind, frontLayout } from '../../design/layout';
import type { StationId } from '../../design/stations';
import type { PhoneDesign } from '../../design/types';
import type { BodyShape } from './shape';

/**
 * Where on a phone a part is that a page of the lab is about, for a label to point at. Millimetres from its middle, as
 * seen from the front: +X right, +Y up, +Z towards the eye. The `nth` label for the system finds another spot on the
 * screen, as all of the screen is the system.
 */
export function placeOf(
  bench: StationId,
  page: string,
  design: PhoneDesign,
  shape: BodyShape,
  nth = 0,
): Vector3 {
  const { half, height, width } = shape;
  const { screen, selfie, earpiece } = frontLayout(design);
  const onScreen = (across: number, up: number) =>
    new Vector3(
      screen.x + screen.width * (across - 0.5),
      screen.y + screen.height * (up - 0.5),
      half,
    );
  const onBack = (x: number, y: number) => new Vector3(-x, y, -half);
  const edge = (...kinds: EdgeKind[]) => {
    const found = edgeLayout(design).parts.find((p) => kinds.includes(p.kind));
    if (!found) return null;
    const { side, at } = found;
    if (side === 'top' || side === 'bottom')
      return new Vector3(at, (side === 'top' ? height : -height) / 2, 0);
    return new Vector3((side === 'right' ? width : -width) / 2, at, 0);
  };
  const foot = new Vector3(0, -height / 2, 0);
  switch (`${bench}/${page}`) {
    case 'drawing/size':
      return new Vector3(width / 2, height / 2 - shape.radius, 0);
    case 'drawing/thickness':
    case 'drawing/edges':
    case 'materials/frame':
      // Where the view along the edge looks.
      return new Vector3(width / 2, height / 2 - 23, 0);
    case 'materials/back':
    case 'materials/surface':
      return onBack(0, -height * 0.12);
    case 'display/panel':
      return onScreen(0.5, 0.55);
    case 'display/light':
      return onScreen(0.8, 0.85);
    case 'display/sharpness':
      return onScreen(0.22, 0.62);
    case 'display/glass':
      return onScreen(0.86, 0.3);
    case 'display/shape':
      return onScreen(0.98, 0.98);
    case 'optics/front':
      return selfie ? new Vector3(selfie.x, selfie.y, half) : onScreen(0.5, 1);
    case 'optics/lenses':
    case 'optics/housing':
    case 'optics/layout': {
      const lens = cameraLayout(design).lenses[0];
      return lens ? onBack(lens.x, lens.y) : onBack(0, height * 0.36);
    }
    case 'core/chip':
      return new Vector3(0, height * 0.27, 0);
    case 'core/cooling':
      return new Vector3(width * 0.1, height * 0.2, 0);
    case 'core/memory':
      return new Vector3(-width * 0.12, height * 0.24, 0);
    case 'core/radio':
      return new Vector3(width * 0.3, height * 0.42, 0);
    case 'power/battery':
      return new Vector3(0, -height * 0.08, 0);
    case 'power/charging':
    case 'power/port':
      return edge('port') ?? foot;
    case 'features/keys':
      return edge('volumeUp', 'mute', 'action', 'camera', 'power') ?? foot;
    case 'features/unlock': {
      if (design.inside.unlock === 'side') return edge('power') ?? foot;
      const { reader } = cameraLayout(design);
      return reader ? onBack(reader.x, reader.y) : onScreen(0.5, 0.14);
    }
    case 'features/sound':
      return earpiece ? new Vector3(earpiece.x, earpiece.y, half) : (edge('grille') ?? foot);
    case 'features/water':
    case 'features/extras':
      return edge('tray', 'card', 'port') ?? foot;
    case 'brand/logo':
      return onBack(0, 0);
    default:
      return onScreen([0.36, 0.68, 0.3, 0.72][nth % 4]!, [0.42, 0.54, 0.7, 0.24][nth % 4]!);
  }
}
