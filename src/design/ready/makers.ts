import type { Company, PhoneDesign } from '../types';

export interface Rival {
  company: Company;
  design: PhoneDesign;
  /** What the phone is like, in a sentence or two. */
  about: string;
}

export const castellan: Company = {
  founder: 'Edmund Varley',
  name: 'Castellan',
  logo: 'bridge',
  colour: '#182c52',
};
export const halvard: Company = {
  founder: 'Ingrid Halvard',
  name: 'Halvard',
  logo: 'summit',
  colour: '#647f93',
};
export const kumquat: Company = {
  founder: 'Bisi Okafor',
  name: 'Kumquat',
  logo: 'daisy',
  colour: '#ff7a2f',
};
export const lenswright: Company = {
  founder: 'Kenji Morita',
  name: 'Lenswright',
  logo: 'iris',
  colour: '#17181a',
};
export const cinderblock: Company = {
  founder: 'Dana Kowalczyk',
  name: 'Cinderblock',
  logo: 'blocks',
  colour: '#b3d930',
};
export const ottoline: Company = {
  founder: 'Ottoline Marsh',
  name: 'Ottoline',
  logo: 'tulip',
  colour: '#8c1329',
};
