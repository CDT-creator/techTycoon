/** A television, told to change channel from across the room. */
export function RemotePicture() {
  return (
    <svg viewBox="0 0 62 46" aria-hidden>
      <rect x="29" y="9" width="27" height="18" rx="2" fill="#17181c" />
      <rect x="31" y="11" width="23" height="14" rx="1" fill="#5b9bb0" />
      <path
        d="M31 21 38 16 43 20 48 14 54 20V24A1 1 0 0 1 53 25H32A1 1 0 0 1 31 24Z"
        fill="#2f6f62"
      />
      <path d="M38 31H47" stroke="#17181c" strokeWidth="2" strokeLinecap="round" />
      <rect
        x="4"
        y="25"
        width="10"
        height="18"
        rx="2.4"
        fill="#17181c"
        transform="rotate(28 9 34)"
      />
      <g fill="none" stroke="var(--glow)" strokeWidth="1.8" strokeLinecap="round">
        <path d="M17 26.500 17.800 25.800" />
        <path d="M19.400 28.400A6 6 0 0 0 16.200 22.400" opacity="0.8" />
        <path d="M23.200 28A10 10 0 0 0 18 18.600" opacity="0.5" />
      </g>
    </svg>
  );
}
