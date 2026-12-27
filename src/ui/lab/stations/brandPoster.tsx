import type { CSSProperties } from 'react';
import type { Company, Hex, PhoneDesign } from '../../../design/types';
import { BackShot } from '../../design/pictures/Photo';
import { onColour } from '../../kit';
import { deepen } from '../../usePhone';
import { LogoMark } from '../pictures/bodyLogo';

/** A colour as the wall it becomes behind a phone, with one lamp on it. */
export function wallOf(hex: Hex): CSSProperties {
  const { wall, glow } = deepen(hex);
  const lit = `color-mix(in oklab, ${glow} 45%, ${wall})`;
  return {
    '--tile': `radial-gradient(circle at var(--lamp, 50% 25%), ${lit}, ${wall} 80%)`,
    '--on-tile': onColour(wall),
  } as CSSProperties;
}

interface PosterProps {
  design: PhoneDesign;
  company: Company | null;
  /** As far as it has been written. */
  name: string;
}

/** The phone on its stage, with its name in large letters: how it will hang on a wall. */
export function Poster({ design, company, name }: PosterProps) {
  return (
    <figure
      className="poster"
      data-long={name.length > 13 || undefined}
      style={wallOf(design.backdrop)}
    >
      <b>{name}</b>
      <p>{design.tagline.trim() || 'Your line goes here'}</p>
      <figcaption>
        <LogoMark company={company} />
        {company?.name ?? 'Your company'}, {design.year}
      </figcaption>
      <div className="poster-phone">
        <BackShot design={design} company={company} />
      </div>
    </figure>
  );
}
