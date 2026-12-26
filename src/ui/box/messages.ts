import { catalog, pick } from '../../design/catalog';
import { typical } from '../../design/engineering';
import type { Company, PhoneDesign } from '../../design/types';

/** Lines for the inside of the lid. The best ones are about this phone. */
export function messagesFor(d: PhoneDesign, company: Company | null): string[] {
  const { inside, camera, body, box } = d;
  const lens = camera.lenses[0] && pick(catalog.lenses, camera.lenses[0]);
  const founder = company?.founder.trim().split(/\s+/)[0];
  const own: (string | false | null | undefined)[] = [
    'Hello.',
    'There you are.',
    founder && `I hope you like it. ${founder}`,
    lens && lens.megapixels >= 12 && 'Go and take a picture of someone.',
    inside.battery >= typical(d.year).battery * 1.1 && 'Charge it tomorrow.',
    body.thickness <= 7.5 && 'Mind the edges. There are hardly any.',
    company && `Made by people at ${company.name}.`,
    box.contents.some((id) => id.startsWith('charger')) && 'Everything you need is under here.',
    'You can stop reading reviews now.',
    'The old one did its best.',
    `This is ${d.name}.`,
    'Keep the box. It holds screws.',
  ];
  return own.filter((line) => typeof line === 'string' && line.length <= 60) as string[];
}
