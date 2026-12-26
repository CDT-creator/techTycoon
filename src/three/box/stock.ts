import type { BoxDesign, Hex } from '../../design/types';
import { catalog, pick } from '../../design/catalog';
import type { Grain } from './paperGrain';

/** How a paper or tray material looks and takes ink. */
export interface PaperLook {
  roughness: number;
  metalness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  sheen: number;
  iridescence: number;
  grain: Grain;
  /** Depth of the grain. */
  relief: number;
  /** Colour of the bare paper. Ink is transparent, so it shows through. */
  tint: Hex | null;
  /** Colour of the cut edge. */
  core: Hex;
  /** Printed with opaque ink that hides the paper colour. */
  opaque: boolean;
}

const plain: Omit<PaperLook, 'roughness' | 'tint'> = {
  metalness: 0,
  clearcoat: 0,
  clearcoatRoughness: 0.3,
  sheen: 0,
  iridescence: 0,
  grain: 'smooth',
  relief: 0.25,
  core: '#e6e1d6',
  opaque: false,
};

const LOOKS: Record<string, Partial<PaperLook>> = {
  coated: { clearcoat: 0.35, clearcoatRoughness: 0.32 },
  gloss: { roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.03 },
  kraft: { grain: 'fibre', relief: 0.8, core: '#a97f52' },
  uncoated: { grain: 'tooth', relief: 0.7 },
  recycledGrey: { grain: 'fleck', relief: 0.8, core: '#9c988e' },
  recycledWhite: { grain: 'fleckLight', relief: 0.5, core: '#cfc9bb' },
  linen: { grain: 'weave', relief: 1 },
  softTouch: { sheen: 0.4, relief: 0.12 },
  cotton: { grain: 'cotton', relief: 1.1, core: '#efe8d8' },
  pearl: { metalness: 0.35, iridescence: 0.7, clearcoat: 0.4, clearcoatRoughness: 0.2 },
  metallic: { metalness: 1, roughness: 0.3, grain: 'brushed', relief: 0.35 },
  blackCore: { grain: 'tooth', relief: 0.45, core: '#1c1c1f', opaque: true },
  stone: { grain: 'mineral', relief: 0.35, core: '#d8d6cf' },
  bambooPaper: { grain: 'husk', relief: 0.75, core: '#d9caa6' },
  seed: { grain: 'petals', relief: 1.7, core: '#cbc2a6' },
};

export function paperLook(id: string): PaperLook {
  const stock = pick(catalog.stocks, id);
  return { ...plain, roughness: stock.roughness, tint: stock.tint, ...LOOKS[stock.id] };
}

export interface TrayLook extends PaperLook {
  /** Roundness of the edge round the phone. */
  lip: number;
  /** Gap round the phone. */
  gap: number;
}

export function trayLook(tray: BoxDesign['tray']): TrayLook {
  const base = { ...plain, tint: null };
  return {
    card: { ...base, roughness: 0.7, grain: 'tooth' as const, lip: 0.025, gap: 0.05 },
    pulp: {
      ...base,
      roughness: 0.95,
      grain: 'pulp' as const,
      relief: 2,
      tint: '#d3cabb' as const,
      lip: 0.26,
      gap: 0.16,
    },
    foam: { ...base, roughness: 0.92, grain: 'foam' as const, relief: 1.3, lip: 0.06, gap: 0.02 },
    velvet: {
      ...base,
      roughness: 0.9,
      grain: 'velvet' as const,
      relief: 1.2,
      sheen: 1,
      lip: 0.2,
      gap: 0.04,
    },
  }[tray];
}
