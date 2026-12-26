import { createLucideIcon } from 'lucide-react';

/** The phone seen from each side, drawn in the same line as the other icons. */
export const PhoneFront = createLucideIcon({
  name: 'phone-front',
  node: [
    ['rect', { key: '1', x: 6, y: 2, width: 12, height: 20, rx: 3 }],
    ['path', { key: '2', d: 'M11 5h2' }],
    ['path', { key: '3', d: 'M10 19h4' }],
  ],
});
export const PhoneBack = createLucideIcon({
  name: 'phone-back',
  node: [
    ['rect', { key: '4', x: 6, y: 2, width: 12, height: 20, rx: 3 }],
    ['rect', { key: '5', x: 8.5, y: 4.5, width: 4, height: 7, rx: 2 }],
    ['path', { key: '6', d: 'M10.5 6.6v.01' }],
    ['path', { key: '7', d: 'M10.5 9.4v.01' }],
  ],
});
export const PhoneEdge = createLucideIcon({
  name: 'phone-edge',
  node: [
    ['rect', { key: '8', x: 9.5, y: 2, width: 5, height: 20, rx: 1.8 }],
    ['path', { key: '9', d: 'M17.5 7v3' }],
    ['path', { key: '10', d: 'M17.5 13v5' }],
  ],
});
export const PhoneApart = createLucideIcon({
  name: 'phone-apart',
  node: [
    ['path', { key: '11', d: 'M3 6.5 8 3v14.5L3 21Z' }],
    ['path', { key: '12', d: 'M12 4.2v14.6' }],
    ['path', { key: '13', d: 'M16 6.5 21 3v14.5L16 21Z' }],
  ],
});
