/**
 * The few real firsts: at most three a year, each on the day it went on sale. Only these stop the
 * clock. A part that a well-known phone brought to everybody, and not the very first one, does not
 * claim to be the first. The days are in the catalogue, and where they come from is in
 * `docs/design/14-dates-of-parts.md`.
 */
export interface Headline {
  title: string;
  /** One or two dry sentences. */
  text: string;
}

// prettier-ignore
const rows: Record<string, [title: string, text: string]> = {
  // 2007
  'frames/goldPlated': ['Dressed for dinner', 'A phone plated in eighteen-carat gold goes on sale. It makes calls exactly as well as the plastic ones.'],
  // 2008
  'panels/oledEarly': ['Black is black', 'A phone screen that lights every dot by itself. Black is black on it, and sunshine is a problem.'],
  // 2009
  'wireless/5': ['Look, no cable', 'Lay the phone on a small stand and it charges without a cable. It takes all night, but nobody has to find the plug.'],
  'chips/anvil2': ['One thousand million ticks', 'The first phone chip to reach one gigahertz is in the shops. It is quick, it is warm, and Lenswright has ordered some.'],
  // 2010
  'resolutions/dense640': ['The dots have gone', 'A phone screen is now so fine that the eye cannot find the dots. People queued from dawn in order not to see them.'],
  'modems/4gFirst': ['Fourth generation', 'Las Vegas gets the first phone on the new fast network. It is not a clever phone, but it finds that out ten times sooner.'],
  // 2011
  'chips/flare2': ['Two heads', 'A phone on sale in Seoul thinks with two cores. One loads the page while the other wonders why it is slow.'],
  'resolutions/hd': ['The living room shrinks', 'A phone in Korea has as many lines as the television at home. The television is said to be taking it badly.'],
  // 2012
  'chips/anvilquad': ['Four of everything', 'Phones now come with four cores. Most apps use two, and the others keep the hand warm.'],
  // 2013
  'lenses/wide41': ['Forty-one million', 'A phone arrives with 41 megapixels and a lump to keep them in. Take the picture first and decide later what it was of.'],
  'unlock/home': ['Your finger, please', 'A phone reads a fingerprint through its own home button. People who chose 1234 as their code may now relax.'],
  // 2014
  'lenses/depth5': ['A second eye', 'A phone goes on sale with two cameras on the back. The second takes no pictures. It only judges how far away you are.'],
  'profile/waterfall': ['Round the corner', 'In Tokyo, a screen bends over the side of a phone and carries on. Nobody has yet explained where to hold it.'],
  // 2015
  'port/reversible': ['Right first time', 'A phone plug now fits either way up. It saves about four seconds a day, and a good deal of language.'],
  'glasses/shatterproof': ['Go on, drop it', 'A phone screen goes on sale that is promised not to shatter. It scratches instead, which is at least quieter.'],
  'resolutions/uhd': ['More dots than eyes', 'A phone now has as many lines as a very large television. Bring a magnifying glass, and a second battery.'],
  // 2016
  'lenses/ultra8': ['Everybody in', 'A second camera takes in the whole room at once. Group photographs no longer need somebody to climb on a chair.'],
  'lenses/tele12': ['Twice as close', 'A phone gets a second lens that brings things twice as near. Portraits improve at once. So does watching the neighbours.'],
  'frames/ceramicFrame': ['Out of the kiln', 'A phone goes on sale with a body of fired ceramic. Keys cannot scratch it. Kitchen floors are another matter.'],
  // 2017
  'unlock/face': ['It knows your face', 'The home button retires. The phone looks at its owner instead, out of a notch that is hard not to look back at.'],
  'refresh/120': ['Twice as smooth', 'A phone for games redraws its screen 120 times a second. After an hour with it, the old one looks like a flick book.'],
  // 2018
  'unlock/underScreen': ['Through the glass', 'A phone in China reads a finger through its own screen. The button is gone, and people still press where it used to be.'],
  'lenses/tele8': ['Third time lucky', 'A phone goes on sale with three cameras on the back. Lenswright is said to be counting its own again.'],
  'cutout/punchLeft': ['A hole in the screen', 'A phone goes on sale with a hole in its screen, for the front camera. This time it is on purpose.'],
  // 2019
  'modems/5gFirst': ['The fifth generation', 'The first 5G phone goes on sale in Seoul. A film takes seconds to arrive. Finding a mast takes the afternoon.'],
  'lenses/peri8': ['Round the bend', 'A long lens now lies flat inside a phone and looks out through a mirror. It sees five times closer, and so do strangers.'],
  'coolings/fan': ['Mind the draught', 'A phone for games has a fan inside. It keeps its speed for hours and sounds like a very small hairdryer.'],
  // 2020
  'charge/120': ['Full in no time', 'At 120 watts a phone fills up in under half an hour. Owners will need another excuse for not calling back.'],
  'cutout/under': ['Now you see it', 'A front camera hides beneath the screen. The picture is whole at last, and selfies look as if taken through a net curtain.'],
  'boxStyle/slim': ['Something is missing', 'A new phone comes in half a box. The charger was left out for the good of the planet, and also of the lorry.'],
  // 2021
  'backs/glassShifting': ['The back that blushes', 'A small edition of a phone changes the colour of its back at a tap, from silver to blue. Its owner cannot decide either.'],
  'lenses/macro50': ['Under the microscope', 'A phone has a microscope on the back. Its first discovery is how badly the table needs a wipe.'],
  // 2022
  'lenses/wide1inch': ['A proper sensor', 'A sensor from a compact camera has been squeezed into a phone. The bump on the back is now the tallest thing about it.'],
  'cutout/pill': ['The gap learns manners', 'The gap in the screen has become a pill that grows and shrinks with the news. It is still a gap, but a busy one.'],
  'modems/5gSatellite': ['A line to the sky', 'A phone can send a few words by satellite, if its owner stands still and points. Climbers are pleased. People who went up there for the quiet are not.'],
  // 2023
  'charge/240': ['Barely time for tea', 'At 240 watts a phone is full in about ten minutes. The charger is the size of a brick, and nearly as light.'],
  'frames/titaniumClad': ['Lighter round the edges', 'A frame of aluminium in a titanium skin goes on sale. The weight has come down. The price was not told.'],
  // 2024
  'glasses/clearCoat': ['Glare, gone', 'New cover glass reflects a quarter of what the old one did. Owners can read it at noon, and no longer see themselves.'],
  'panels/oledTandem': ['Two layers, one light', 'A phone screen with two layers of light goes on sale. They share the work, which is more than most offices manage.'],
  'sideKey/both': ['The button is back', 'After years of taking buttons away, a maker is proud to add one. It takes photographs, sometimes on purpose.'],
  // 2025
  'lenses/peri200': ['Two hundred million, far off', 'The long zoom now counts 200 megapixels. Lenswright wants one for its next phone, and a bigger pocket to go with it.'],
  'selfies/selfie18': ['A square deal', 'A front camera with a square sensor takes wide or tall pictures without turning the phone. Wrists everywhere are grateful.'],
  'coolings/pump': ['Plumbing', 'A phone for games pumps liquid past its chip, as a large computer does. If it gurgles, it is working.'],
  // 2026
  'chips/anvil11': ['Two nanometres', 'The first phone chip made at two nanometres is on sale, with ten cores. Nobody can see the difference, which is the point.'],
  'lenses/peri50long': ['Ten times closer', 'A phone zooms ten times with 50 megapixels. Birdwatchers are delighted. The birds have asked for a statement.'],
};

export const headlineKeys = Object.keys(rows);
/** The page of a part that is a real first. Undefined for all the others. */
export function headlineOf(key: string): Headline | undefined {
  const row = rows[key];
  return row && { title: row[0], text: row[1] };
}
