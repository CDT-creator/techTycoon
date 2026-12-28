import brand from '../../assets/objects/brand.webp';
import bug from '../../assets/objects/bug.webp';
import calendar from '../../assets/objects/calendar.webp';
import campaign from '../../assets/objects/campaign.webp';
import carton from '../../assets/objects/carton.webp';
import cash from '../../assets/objects/cash.webp';
import core from '../../assets/objects/core.webp';
import cost from '../../assets/objects/cost.webp';
import display from '../../assets/objects/display.webp';
import drawing from '../../assets/objects/drawing.webp';
import factory from '../../assets/objects/factory.webp';
import fans from '../../assets/objects/fans.webp';
import features from '../../assets/objects/features.webp';
import forecast from '../../assets/objects/forecast.webp';
import heat from '../../assets/objects/heat.webp';
import hourglass from '../../assets/objects/hourglass.webp';
import hours from '../../assets/objects/hours.webp';
import materials from '../../assets/objects/materials.webp';
import money from '../../assets/objects/money.webp';
import news from '../../assets/objects/news.webp';
import optics from '../../assets/objects/optics.webp';
import power from '../../assets/objects/power.webp';
import prototype from '../../assets/objects/prototype.webp';
import review from '../../assets/objects/review.webp';
import rival from '../../assets/objects/rival.webp';
import sheet from '../../assets/objects/sheet.webp';
import shop from '../../assets/objects/shop.webp';
import software from '../../assets/objects/software.webp';
import space from '../../assets/objects/space.webp';
import speed from '../../assets/objects/speed.webp';
import star from '../../assets/objects/star.webp';
import stock from '../../assets/objects/stock.webp';
import testlab from '../../assets/objects/testlab.webp';
import thickness from '../../assets/objects/thickness.webp';
import tick from '../../assets/objects/tick.webp';
import truck from '../../assets/objects/truck.webp';
import weight from '../../assets/objects/weight.webp';

/** One small picture per place in the lab, one per consequence figure, and those of a launch. */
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
  // A rival's phone, and coins: small sums. For large ones there are banknotes, `cash`.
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
  // From the workbench to the shops: the places, the phone on its way, and its parcels.
  prototype,
  testlab,
  factory,
  shop,
  bug,
  carton,
  stock,
  truck,
  // The company: its days, its money and the people who follow it.
  calendar,
  hourglass,
  cash,
  forecast,
  campaign,
  fans,
  // What the world makes of it, and a thing well done.
  review,
  star,
  news,
  tick,
} satisfies Record<string, string>;

export type ObjectId = keyof typeof objects;
