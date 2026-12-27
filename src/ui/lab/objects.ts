import brand from '../../assets/objects/brand.webp';
import core from '../../assets/objects/core.webp';
import cost from '../../assets/objects/cost.webp';
import display from '../../assets/objects/display.webp';
import drawing from '../../assets/objects/drawing.webp';
import features from '../../assets/objects/features.webp';
import heat from '../../assets/objects/heat.webp';
import hours from '../../assets/objects/hours.webp';
import locked from '../../assets/objects/locked.webp';
import materials from '../../assets/objects/materials.webp';
import money from '../../assets/objects/money.webp';
import optics from '../../assets/objects/optics.webp';
import power from '../../assets/objects/power.webp';
import rival from '../../assets/objects/rival.webp';
import sheet from '../../assets/objects/sheet.webp';
import software from '../../assets/objects/software.webp';
import space from '../../assets/objects/space.webp';
import speed from '../../assets/objects/speed.webp';
import thickness from '../../assets/objects/thickness.webp';
import weight from '../../assets/objects/weight.webp';

/** One small picture per place in the lab, one per consequence figure, and a few more. */
export const objects = {
  // The nine stations and the sign-off desk.
  drawing,
  materials,
  display,
  optics,
  core,
  power,
  features,
  software,
  brand,
  sheet,
  // A part that is not out yet, a rival's phone, and cash.
  locked,
  rival,
  money,
  // The figures under the phone.
  hours,
  weight,
  thickness,
  heat,
  speed,
  space,
  cost,
} satisfies Record<string, string>;

export type ObjectId = keyof typeof objects;
