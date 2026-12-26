import { TriangleAlert } from 'lucide-react';
import { memo, useState } from 'react';
import { sound } from '../../../audio';
import { choices } from '../../../design/catalog';
import { limits } from '../../../design/engineering';
import type { LogoFinish, LogoPlace, PhoneDesign } from '../../../design/types';
import { useGame } from '../../../state/store';
import { Button, Icon, measure, OptionGrid, Slider } from '../../kit';
import { logoTrouble } from '../logoCheck';
import { type PanelProps, patch } from '../panel';
import { LogoShot } from '../pictures/Photo';
import { Advice, PartTabs, problemsIn, serious } from '../pictures/parts';
import { LogoColour } from './logo/LogoColour';
import { Words } from './logo/Words';

const TABS = { place: 'Place', finish: 'Finish', colour: 'Colour', words: 'Words' };
type Tab = keyof typeof TABS;

const percent = (n: number) => measure(Math.round(n * 100), 1, '%');
const withBrand = (d: PhoneDesign, brand: Partial<PhoneDesign['brand']>) =>
  patch('brand', brand)(d);

/** The company's mark and anything written on the back. */
export const LogoPanel = memo(function LogoPanel({ design, edit, look }: PanelProps) {
  const [tab, setTab] = useState<Tab>('place');
  const company = useGame((s) => s.company);
  const { name, year, brand } = design;
  const bare = brand.place === 'none';
  const change = (fields: Partial<PhoneDesign['brand']>, group: string, note: string) => {
    edit(patch('brand', fields), `brand.${group}`, note);
    look(fields.place || group === 'smallPrint' ? 'back' : 'logo');
  };
  const shared = { design, change };
  return (
    <div className="design-part">
      <PartTabs label="Part of the logo" tabs={TABS} value={tab} onChange={(to) => setTab(to)} />
      <Advice problems={problemsIn(design, 'brand').filter(serious)} edit={edit} />
      <FaintLogo {...{ design, edit, look }} />
      {tab === 'place' && (
        <>
          <div className="design-uprights">
            <OptionGrid
              label="Place"
              options={choices.logoPlace}
              value={brand.place}
              variant="compact"
              picture={(o) => (
                <LogoShot
                  company={company}
                  design={withBrand(design, { place: o.id as LogoPlace })}
                />
              )}
              onChange={(id, o) => {
                sound('pick');
                const where = o.name.toLowerCase();
                const note =
                  id === 'none'
                    ? `Left the logo off ${name}`
                    : `Moved the logo on ${name}: ${where}`;
                change({ place: id as LogoPlace }, 'place', note);
              }}
            />
          </div>
          {!bare && (
            <Slider
              label="Size"
              value={brand.size}
              {...limits.logoSize}
              standard={1}
              format={percent}
              onChange={(size) => change({ size }, 'size', `Resized the logo on ${name}`)}
            />
          )}
        </>
      )}
      {tab === 'finish' &&
        (bare ? (
          <NoLogo />
        ) : (
          <OptionGrid
            label="How it is made"
            options={choices.logoFinish}
            value={brand.finish}
            year={year}
            fill
            picture={(o) => (
              <LogoShot
                close
                company={company}
                design={withBrand(design, { finish: o.id as LogoFinish })}
              />
            )}
            onChange={(id, o) => {
              sound('pick');
              const note = `Made the logo on ${name} ${o.name.toLowerCase()}`;
              change({ finish: id as LogoFinish }, 'finish', note);
            }}
          />
        ))}
      {tab === 'colour' && (bare ? <NoLogo /> : <LogoColour {...shared} />)}
      {tab === 'words' && <Words {...shared} company={company} />}
    </div>
  );
});

const NoLogo = () => (
  <p className="design-lead">There is no logo on this phone. Choose a place for one first.</p>
);

/** Speaks up when the logo would be lost against the back. */
function FaintLogo({ design, edit, look }: PanelProps) {
  const trouble = logoTrouble(design);
  if (!trouble) return null;
  return (
    <div className="design-notice" role="status">
      <Icon of={TriangleAlert} size={20} />
      <p>{trouble.text}</p>
      <Button
        size="s"
        onClick={() => {
          sound('success');
          edit(trouble.fix.apply, 'brand.fix', `Made the logo on ${design.name} easier to see`);
          look('logo');
        }}
      >
        {trouble.fix.label}
      </Button>
    </div>
  );
}
