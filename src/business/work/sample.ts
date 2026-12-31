import type { PhoneDesign } from '../../design/types';
import { priceOf } from '../level';
import { between, drawn, luck } from '../luck';
import { FAULT_POINTS } from '../points';
import type { Business, Cents, FactoryFault, Job, Place } from '../types';
import { factoryRisk, faultName, faultPlace, type Risk, wayRound } from './faults';

/** Days it takes to take a fault out of the line. */
const FIX_DAYS = 4;
/** Days until another part is there, and the papers say so. */
const CHANGE_DAYS = 6;

/** The first phones off the line, well made or not. Drawn once, when they arrive. */
export function firstSample(
  design: PhoneDesign,
  { seed, project }: Pick<Business, 'seed'> & Partial<Pick<Business, 'project'>>,
): FactoryFault {
  const { chance, risks } = factoryRisk(design, project?.trouble);
  const fault = luck(seed, design.id, 'sample fault') < chance;
  const one = fault ? drawn(risks, luck(seed, design.id, 'which fault')) : null;
  return one ? { id: one.id, answer: 'open' } : { id: '', answer: 'clean' };
}

export interface SampleAnswer {
  id: 'fix' | 'ship' | 'change';
  what: string;
  days: number;
  money: Cents;
  /** Points of Reliability it costs. */
  points: number;
  /** The design after it. Only a change of design is another one. */
  design: PhoneDesign;
}
export interface Sample {
  /** How likely a fault was with this design, and where it could have come from. */
  chance: number;
  risks: Risk[];
  /** Null when the first phones came out well. */
  fault: {
    id: string;
    name: string;
    /** "One in twelve has a gap between glass and frame." */
    says: string;
    why: string;
    place: Place;
  } | null;
  answers: SampleAnswer[];
}

// prettier-ignore
const NUMBERS = ['six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen'];

export function sampleOf({ business, project, design }: Job): Sample {
  const { chance, risks } = factoryRisk(design, project.trouble);
  const { fault } = project;
  if (!fault || fault.answer !== 'open') return { chance, risks, fault: null, answers: [] };
  const { id } = fault;
  const often =
    NUMBERS[between(luck(business.seed, design.id, 'how often'), 0, NUMBERS.length - 1)]!;
  const way = wayRound(id, design);
  const answers: (SampleAnswer | false)[] = [
    {
      id: 'fix',
      what: 'Set the line up again',
      days: FIX_DAYS,
      money: priceOf('fix', project.year),
      points: 0,
      design,
    },
    {
      id: 'ship',
      what: 'Ship it as it is',
      days: 0,
      money: 0,
      points: -FAULT_POINTS,
      design,
    },
    !!way && {
      id: 'change',
      what: way.what,
      days: CHANGE_DAYS,
      money: priceOf('papers', project.year),
      points: 0,
      design: way.change(design),
    },
  ];
  return {
    chance,
    risks,
    fault: {
      id,
      name: faultName(id),
      says: `One phone in ${often} has ${faultName(id)}.`,
      why: risks.find((r) => r.id === id)?.why ?? '',
      place: faultPlace(id),
    },
    answers: answers.filter((a) => a !== false),
  };
}
