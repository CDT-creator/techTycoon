import { createLucideIcon } from 'lucide-react';

/** The box seen from each side, drawn in the same line as the other icons. */
export const BoxFront = createLucideIcon({
  name: 'box-front',
  node: [
    ['rect', { key: '1', x: 5, y: 3, width: 14, height: 18, rx: 1 }],
    ['rect', { key: '2', x: 9, y: 6.5, width: 6, height: 11, rx: 1.4 }],
  ],
});
export const BoxSide = createLucideIcon({
  name: 'box-side',
  node: [
    ['rect', { key: '3', x: 8, y: 3, width: 8, height: 18, rx: 1 }],
    ['path', { key: '4', d: 'M10.6 7v5' }],
    ['path', { key: '5', d: 'M13.4 7v3' }],
    ['path', { key: '6', d: 'M10.6 17.5h2.8' }],
  ],
});
export const BoxBack = createLucideIcon({
  name: 'box-back',
  node: [
    ['rect', { key: '7', x: 5, y: 3, width: 14, height: 18, rx: 1 }],
    ['path', { key: '8', d: 'M8 7h5' }],
    ['path', { key: '9', d: 'M8 10h7' }],
    ['path', { key: '10', d: 'M8.5 15v3' }],
    ['path', { key: '11', d: 'M11 15v3' }],
    ['path', { key: '12', d: 'M13 15v3' }],
    ['path', { key: '13', d: 'M15.5 15v3' }],
  ],
});
export const BoxOpen = createLucideIcon({
  name: 'box-open',
  node: [
    ['path', { key: '14', d: 'M4 13h16v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1Z' }],
    ['path', { key: '15', d: 'm3.6 9 15.6-5.6' }],
    ['path', { key: '16', d: 'M8.5 17h7' }],
  ],
});
