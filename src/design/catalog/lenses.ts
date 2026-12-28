import { arriving, type When } from '../days';
import type { Lens } from './types';

type Row = [
  id: string,
  name: string,
  arrives: When,
  cost: number,
  megapixels: number,
  quality: number,
  depth: number,
  ring: number,
  zoom: number,
  blurb: string,
];

function group(type: Lens['type'], rows: Row[]): Lens[] {
  return rows.map(([id, name, arrives, cost, megapixels, quality, depth, ring, zoom, blurb]) => ({
    id,
    name,
    type,
    ...arriving(arrives),
    cost,
    megapixels,
    quality,
    depth,
    ring,
    zoom,
    blurb,
  }));
}

// Columns: id, name, the year or the day it arrives, cost, megapixels, quality, depth in mm, ring size, zoom.

/** The everyday camera. Every phone needs one. */
// prettier-ignore
const wide = group('wide', [
  ['wide03', '0.3 MP basic', 2007, 2, 0.3, 0.3, 3.2, 0.6, 1, 'Good enough for a contact picture. Nothing more.'],
  ['wide2', '2 MP fixed focus', 2007, 6, 2, 1, 4.2, 0.7, 1, 'Decent snaps in sunshine. Close-ups are always blurred.'],
  ['wide5', '5 MP autofocus', 2007, 21, 5, 2.4, 7.4, 0.85, 1, 'Real photos you can print. The moving lens makes the phone thicker.'],
  ['wide3', '3 MP autofocus', '2008-02-18', 9, 3.2, 1.9, 5.6, 0.75, 1, 'Sharp close-ups at a fair price. Grainy after sunset.'],
  ['wide8early', '8 MP fine detail', '2009-01-19', 18, 8, 3.8, 8.2, 0.9, 1, 'Detail enough for a poster. Slow to focus, and thick.'],
  ['wide5bright', '5 MP bright sensor', '2010-06-04', 15, 5, 5, 5.6, 0.8, 1, 'Fewer pixels that catch more light. Better evening photos.'],
  ['wide8', '8 MP bright sensor', '2011-04-04', 18, 8, 7.5, 6, 0.85, 1, 'Sharp, fast and thin. Dear for what it is.'],
  ['wide5cheap', '5 MP simple', '2012-01-23', 5.5, 5, 3.2, 4.4, 0.7, 1, 'Costs little and works in daylight. No help in the dark.'],
  ['wide41', '41 MP giant sensor', '2013-07-26', 38, 41, 19, 11.6, 1.35, 1, 'Zoom in after taking the picture. Needs a very large bump.'],
  ['wide13', '13 MP bright sensor', '2013-02-09', 19, 13, 10.5, 6.2, 0.85, 1, 'Plenty of detail for large prints. Night shots are only fair.'],
  ['wide4', '4 MP large pixels', '2013-03-22', 17, 4, 9.5, 5.4, 0.85, 1, 'Bright, clean pictures indoors. Too few pixels to crop.'],
  ['wide16', '16 MP steady', '2014-09-26', 23, 16, 16, 7, 0.95, 1, 'The lens floats to cancel shaky hands. Adds depth and cost.'],
  ['wide13cheap', '13 MP simple', '2016-01-25', 8, 13, 13, 5.2, 0.8, 1, 'Fine photos in good light for a low price. No steadying.'],
  ['wide12', '12 MP fast focus', '2016-03-11', 26, 12, 26, 6.6, 0.95, 1, 'Every pixel helps to focus, so moving children stay sharp. Not cheap.'],
  ['wide12iris', '12 MP moving iris', '2018-03-16', 31, 12, 37, 7, 1, 1, 'Opens for the dark and closes for the sun. More parts to go wrong.'],
  ['wide48', '48 MP four-in-one', '2019-01-15', 18, 48, 30, 6.4, 0.95, 1, 'Joins four pixels into one at night. Great value, plain colours.'],
  ['wide108', '108 MP detail', '2020-03-06', 34, 108, 50, 8.6, 1.15, 1, 'Huge files with room to crop. Slow to save and hard to focus up close.'],
  ['wide12large', '12 MP large sensor', '2020-11-13', 29, 12, 53, 7.4, 1.1, 1, 'Quick and clean at night. Fewer pixels than its rivals.'],
  ['wide50cheap', '50 MP simple', '2021-01-04', 9, 50, 29, 5.8, 0.9, 1, 'A lot of camera for little money. Detail falls away indoors.'],
  ['wide50', '50 MP all-round', '2021-04-12', 27, 50, 62, 7, 1, 1, 'Sharp by day and good at night. A safe choice for most phones.'],
  ['wide1inch', '50 MP one-inch', '2022-07-06', 62, 50, 83, 10.4, 1.35, 1, 'A sensor from a compact camera. Beautiful blur, and a bump to match.'],
  ['wide200', '200 MP detail', '2023-02-17', 40, 200, 73, 8, 1.1, 1, 'Crop far into a picture and keep it sharp. Night shots trail larger sensors.'],
  ['wide50mid', '50 MP steady', '2023-06-26', 17, 50, 55, 6.4, 0.95, 1, 'Steady night shots at a mid-range price. Video is only average.'],
  ['wide50iris', '50 MP one-inch, moving iris', '2024-02-26', 74, 50, 93, 10.8, 1.4, 1, 'Real control over blur, like a proper camera. Thick, heavy and costly.'],
  ['wide50cheap2', '50 MP simple 2', '2025-06-09', 12, 50, 48, 5.8, 0.9, 1, 'Close to a mid-range camera, for budget money. No steadying.'],
  ['wide50range', '50 MP high range', '2025-02-10', 39, 50, 91, 8.2, 1.15, 1, 'Holds bright sky and deep shade in one shot. Costs more than its size suggests.'],
  ['wide200large', '200 MP large sensor', '2026-04-24', 84, 200, 100, 10.2, 1.35, 1, 'The best phone camera made: detail and low light together. The dearest too.'],
]);

/** Fits more into the picture. */
// prettier-ignore
const ultrawide = group('ultrawide', [
  ['ultra8', '8 MP ultrawide', '2016-03-31', 8, 8, 11, 5, 0.8, 0.5, 'Fits a whole room in the frame. Soft corners.'],
  ['ultra13', '13 MP ultrawide', '2016-12-05', 12, 13, 16, 5.4, 0.85, 0.6, 'Wide views with fair detail. Bends straight lines at the edges.'],
  ['ultra5', '5 MP ultrawide', '2019-07-08', 3, 5, 9, 4.4, 0.7, 0.6, 'The cheapest way to get a wide view. Poor after dark.'],
  ['ultra16', '16 MP ultrawide', '2019-03-08', 12, 16, 29, 5.4, 0.85, 0.6, 'Sharp landscapes with straighter lines. Fixed focus, so no close-ups.'],
  ['ultra12', '12 MP ultrawide', '2020-05-04', 10, 12, 40, 5.4, 0.9, 0.5, 'Good wide shots that match the main camera. Grainy in dim rooms.'],
  ['ultra8cheap', '8 MP simple ultrawide', '2021-06-14', 4.5, 8, 22, 4.6, 0.75, 0.6, 'Fine for holidays in the sun. A clear drop from the main camera.'],
  ['ultra50', '50 MP ultrawide', '2022-02-07', 17, 50, 60, 6, 1, 0.6, 'As sharp as the main camera. Focuses close, so it can replace a macro lens.'],
  ['ultra50large', '50 MP large ultrawide', '2024-04-15', 25, 50, 76, 7.2, 1.1, 0.5, 'Clean wide shots at night. Needs as much space as a main camera.'],
  ['ultra48', '48 MP fast ultrawide', '2025-01-20', 30, 48, 86, 7, 1.1, 0.5, 'Quick focus and steady video. Only a dear phone can carry the price.'],
]);

/** Brings things closer. */
// prettier-ignore
const tele = group('tele', [
  ['tele12', '12 MP 2x zoom', '2016-09-16', 16, 12, 18, 5.6, 0.85, 2, 'Twice as close with flattering portraits. Switches off in dim light.'],
  ['tele13', '13 MP 2x simple', '2017-06-05', 8, 13, 13, 5, 0.8, 2, 'Cheap portraits with natural faces. Shaky at night.'],
  ['tele8', '8 MP 3x zoom', '2018-04-06', 14, 8, 24, 6, 0.85, 3, 'Reaches the stage from row ten. Low detail once you crop.'],
  ['tele12steady', '12 MP 2.5x steady', '2020-11-13', 18, 12, 40, 6.2, 0.9, 2.5, 'Steadied for sharp portraits indoors. Modest reach.'],
  ['tele10', '10 MP 3x zoom', '2021-01-29', 15, 10, 47, 6.2, 0.9, 3, 'Reliable zoom in a thin phone. Small sensor, so it needs light.'],
  ['tele32', '32 MP 2x portrait', '2022-12-05', 12, 32, 45, 5.4, 0.9, 2, 'Lovely faces for a fair price. Not much use for distant things.'],
  ['tele50', '50 MP 3x zoom', '2023-03-20', 27, 50, 71, 7, 1.05, 3, 'Sharp zoom day and night. Takes up a lot of space inside.'],
  ['tele50close', '50 MP 3.5x close-up', '2025-04-21', 36, 50, 87, 7.6, 1.1, 3.5, 'Zooms far and also shoots insects from 10 cm. Costs as much as a main camera.'],
]);

/** Light turns a corner, so long zoom fits in a thin phone. */
// prettier-ignore
const periscope = group('periscope', [
  ['peri8', '8 MP 5x periscope', '2019-04-06', 27, 8, 29, 5.8, 0.95, 5, 'The first long zoom in a slim body. Dark, soft pictures indoors.'],
  ['peri10', '10 MP 10x periscope', '2021-01-29', 33, 10, 42, 6.8, 1, 10, 'Read a sign across the street. Useless for anything near.'],
  ['peri12', '12 MP 5x periscope', '2022-01-24', 28, 12, 54, 5.9, 1, 5, 'Good reach with steady video. Leaves less room for the battery.'],
  ['peri64', '64 MP 3x periscope', '2022-04-22', 25, 64, 58, 5.6, 1, 3, 'Portraits and mid-distance zoom in one. Limited reach.'],
  ['peri50', '50 MP 5x periscope', '2023-04-21', 36, 50, 71, 6.4, 1.05, 5, 'Clear at 10x and usable at 30x. A large, costly part.'],
  ['peri200', '200 MP 4x periscope', '2025-03-03', 47, 200, 91, 7.6, 1.2, 4, 'Crops in to 15x and still looks sharp. A very large part to find room for.'],
  ['peri50long', '50 MP 10x periscope', '2026-04-24', 54, 50, 94, 7.2, 1.15, 10, 'Wildlife from the car window. Very expensive for something used now and then.'],
]);

/** Close-ups. */
// prettier-ignore
const macro = group('macro', [
  ['macro2', '2 MP macro', '2019-05-31', 1, 2, 3, 3.2, 0.55, 1, 'Focuses at 4 cm. Mostly there to add a lens to the count.'],
  ['macro5', '5 MP macro', '2019-12-27', 2.2, 5, 14, 3.6, 0.6, 1, 'Nice flowers and coins in bright light. Little use otherwise.'],
  ['macro50', '50 MP microscope', '2021-03-19', 10, 50, 46, 5, 0.9, 1, 'Shows threads and pollen at 30 times life size. A party trick for most people.'],
]);

/** Black and white. */
// prettier-ignore
const mono = group('mono', [
  ['mono13', '13 MP black and white', '2016-04-29', 8, 13, 19, 4.8, 0.85, 1, 'Adds detail to colour shots and takes real black and white. Few people use it.'],
  ['mono20', '20 MP black and white', '2016-11-03', 12, 20, 30, 5.2, 0.9, 1, 'Crisp, moody pictures with fine detail. Money most buyers will not notice.'],
  ['mono2', '2 MP black and white', '2020-06-08', 0.8, 2, 3, 3, 0.55, 1, 'Fills an empty ring for under a dollar. Adds almost nothing.'],
]);

/** Measures distance, to blur backgrounds. */
// prettier-ignore
const depth = group('depth', [
  ['depth5', '5 MP depth', '2014-03-25', 4.5, 5, 5, 4, 0.7, 1, 'Blurs the background in portraits. Hair and glasses confuse it.'],
  ['depth2', '2 MP depth', '2018-06-11', 1.1, 2, 3, 3, 0.55, 1, 'A cheap helper for portraits. Software can do nearly the same.'],
  ['depthTime', 'Light-timing sensor', '2019-02-18', 5, 0.3, 21, 3.8, 0.65, 1, 'Times a flash of light to judge distance, even in the dark. Short range.'],
  ['depthLaser', 'Laser scanner', '2020-10-23', 8, 0.1, 44, 3.8, 0.7, 1, 'Maps a room in seconds and focuses at night. Few apps use it.'],
]);

export const lenses: Lens[] = [
  ...wide,
  ...ultrawide,
  ...tele,
  ...periscope,
  ...macro,
  ...mono,
  ...depth,
];
