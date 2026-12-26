import { catalog } from '../../../design/catalog';
import { bodyPath, boxPath, cameraLayout, edgeLayout } from '../../../design/layout';
import type { Company, PhoneDesign } from '../../../design/types';
import { monogram } from '../../../three/logo';
import { BackFace, FrontFace } from './phone';

/** Small live pictures for the row of sections. Each is drawn at 44 by 44. */

/** The outline with the two sizes that matter most marked beside it. */
export function ShapeIcon({ design }: { design: PhoneDesign }) {
  const { width, height } = design.body;
  const tall = 122;
  const k = tall / height;
  const w = width * k;
  return (
    <svg viewBox="-80 -80 160 160" aria-hidden>
      <g transform={`translate(12 -6) scale(${k})`}>
        <path d={bodyPath(design)} fill={design.back.colour} />
        <path
          d={bodyPath(design)}
          fill="none"
          stroke={design.frame.colour}
          strokeWidth={5}
          transform="scale(0.965 0.982)"
        />
      </g>
      <path
        d={`M${12 - w / 2 - 17} -67V55M${12 - w / 2} 70H${12 + w / 2}`}
        className="design-rule"
      />
    </svg>
  );
}

/** The back meeting the frame, like two samples on a table. */
export function FinishIcon({ design }: { design: PhoneDesign }) {
  const { back, frame } = design;
  return (
    <svg viewBox="0 0 44 44" aria-hidden>
      <rect x="15" y="4" width="25" height="25" rx="6" fill={frame.colour} />
      <rect x="15" y="4" width="25" height="25" rx="6" className="design-hair" />
      <rect x="4" y="14" width="26" height="26" rx="6" fill={back.colour} />
      {back.pattern !== 'solid' && (
        <path d="M4 34V20a6 6 0 0 1 6-6h14Z" fill={back.colour2} opacity={back.patternStrength} />
      )}
      <rect x="4" y="14" width="26" height="26" rx="6" className="design-hair" />
    </svg>
  );
}

export const ScreenIcon = ({ design }: { design: PhoneDesign }) => <FrontFace design={design} />;

/** The camera, close up. */
export function CamerasIcon({ design }: { design: PhoneDesign }) {
  const { x, y, width, height } = cameraLayout(design).bounds;
  const size = Math.max(width, height, 16) + 5;
  return (
    <span className="design-tile">
      <BackFace design={design} viewBox={`${x - size / 2} ${-y - size / 2} ${size} ${size}`} />
    </span>
  );
}

/** The bottom edge around the port. */
export function DetailsIcon({ design }: { design: PhoneDesign }) {
  const t = design.body.thickness;
  const parts = edgeLayout(design).parts.filter((p) => p.side === 'bottom');
  const grille = parts.find((p) => p.kind === 'grille' && p.at > 0);
  const port = parts.find((p) => p.kind === 'port');
  const r = Math.min(t * 0.42, 3.4);
  return (
    <span className="design-tile">
      <svg viewBox="-9 -14 28 28" aria-hidden>
        <path
          d={boxPath({ x: 0, y: 0, width: 90, height: t * 1.5, radius: r })}
          fill={design.frame.colour}
        />
        {port && (
          <path
            d={boxPath({ x: 0, y: 0, width: port.length, height: port.width, radius: port.width })}
            fill="#0c0c0e"
          />
        )}
        {grille &&
          [0, 1, 2, 3].map((i) => <circle key={i} cx={8.4 + i * 2.7} r={0.85} fill="#0c0c0e" />)}
      </svg>
    </span>
  );
}

/** A chip with its legs. */
export const InsideIcon = () => (
  <svg viewBox="0 0 44 44" aria-hidden>
    <path
      d="M14 5v34M22 5v34M30 5v34M5 14h34M5 22h34M5 30h34"
      className="design-rule"
      strokeWidth="2.4"
    />
    <rect x="9" y="9" width="26" height="26" rx="4" fill="#2b2c30" />
    <rect x="14.5" y="14.5" width="15" height="15" rx="2" fill="#8d9097" />
  </svg>
);

interface LogoIconProps {
  design: PhoneDesign;
  company: Company | null;
}
export function LogoIcon({ design, company }: LogoIconProps) {
  const logo = catalog.logos.find((l) => l.id === company?.logo);
  return (
    <svg viewBox="0 0 44 44" aria-hidden>
      <rect x="4" y="4" width="36" height="36" rx="9" fill={design.back.colour} />
      <rect x="4" y="4" width="36" height="36" rx="9" className="design-hair" />
      {logo ? (
        <path d={logo.path} fill={design.brand.colour} transform="translate(12 12) scale(0.2)" />
      ) : (
        <text x="22" y="28" textAnchor="middle" fill={design.brand.colour} className="design-mono">
          {monogram(company?.name ?? '')}
        </text>
      )}
    </svg>
  );
}

/** The overall score on a ring. */
export function ReportIcon({ score }: { score: number }) {
  return (
    <svg viewBox="0 0 44 44" aria-hidden>
      <circle cx="22" cy="22" r="17" pathLength="100" className="design-ring" />
      <circle
        cx="22"
        cy="22"
        r="17"
        pathLength="100"
        strokeDasharray={`${score} 100`}
        transform="rotate(-90 22 22)"
        className="design-ring design-ring-on"
      />
      <text x="22" y="27" textAnchor="middle" className="design-score">
        {score}
      </text>
    </svg>
  );
}
