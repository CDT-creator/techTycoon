import type { PhoneDesign } from '../../../design/types';
import type { Business, Project } from '../../types';
import { trialsOf } from '../own';
import type { Claim, ClaimKind, Proof, Seen } from '../types';
import { claimFigure, claimLine, claimsOf, kinds } from './kinds';

/** Beyond this many times what was seen to hold, nobody can call it a guess any more. */
const FAR = 1.5;

/** Figures that every round of the lab brings home, without anybody asking. */
const MEASURED: readonly ClaimKind[] = ['fall', 'hours'];

/** What is known of a phone: what the player saw, and what the lab measured. */
export function knownOf(
  kind: ClaimKind,
  design: PhoneDesign,
  { project, seed }: Pick<Business, 'project' | 'seed'>,
): Seen {
  if (project?.design !== design.id) return {};
  if (project.rounds > 0 && MEASURED.includes(kind)) {
    const truth = kinds[kind].truth(design, seed);
    return { held: truth, gave: truth };
  }
  return trialsOf(project).shown[kind] ?? {};
}

/** How a claim stands against what is known: seen to hold, seen to fail or far beyond it, or neither. */
export function proofOf(value: number, { held, gave }: Seen): Proof {
  if (held !== undefined && value <= held + 1e-6) return 'proved';
  if (gave !== undefined && value >= gave - 1e-6) return 'untrue';
  return held !== undefined && value > held * FAR ? 'untrue' : 'guess';
}

/** One line of the box with everything there is to say about it. */
export interface ClaimCard extends Claim {
  line: string;
  figure: string;
  known: Seen;
  proof: Proof;
}
/** The lines on the box of a phone: as they stand today, or as they were printed once it was launched. */
export function claimCards(
  design: PhoneDesign,
  business: Business | null | undefined,
): ClaimCard[] {
  const printed = business?.products.find((p) => p.design === design.id)?.claims?.printed;
  return claimsOf(design).map((claim) => {
    const known = business ? knownOf(claim.kind, design, business) : {};
    return {
      ...claim,
      line: claimLine(claim, design),
      figure: claimFigure(claim),
      known,
      proof: printed?.find((p) => p.kind === claim.kind)?.proof ?? proofOf(claim.value, known),
    };
  });
}

/** Whether nothing on the box is more than somebody has seen. */
export const allProved = (design: PhoneDesign, project: Project, seed: number) =>
  claimsOf(design).every(
    ({ kind, value }) => proofOf(value, knownOf(kind, design, { project, seed })) === 'proved',
  );
