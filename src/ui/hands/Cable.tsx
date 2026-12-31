interface CableProps {
  /** Already in the phone. */
  within: boolean;
  onPlug(): void;
}

/** The end of a charging cable under an empty phone. */
export function Cable({ within, onPlug }: CableProps) {
  return (
    <button
      type="button"
      className="hands-cable"
      data-in={within || undefined}
      disabled={within}
      onClick={onPlug}
    >
      <svg viewBox="0 0 60 78" aria-hidden>
        <path d="M22 1h16v13H22z" fill="#c9ced3" />
        <path d="M26 5h2v5h-2zM32 5h2v5h-2z" fill="#5d646b" />
        <path d="M17 14h26v22c0 5-4 8-8 8H25c-4 0-8-3-8-8z" fill="#f4f1ea" />
        <path d="M30 44v34" stroke="#f4f1ea" strokeWidth="7" />
      </svg>
      <span>{within ? 'It is filling up' : 'Plug it in'}</span>
    </button>
  );
}
