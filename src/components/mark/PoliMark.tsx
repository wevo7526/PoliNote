type PoliMarkProps = {
  className?: string;
  animated?: boolean;
};

/** Branching folio mark — notebook spine meeting an argument tree. */
export function PoliMark({ className }: PoliMarkProps) {
  return (
    <svg
      viewBox="0 0 240 240"
      className={className}
      aria-hidden
      role="img"
    >
      <rect
        x="18"
        y="18"
        width="204"
        height="204"
        fill="none"
        stroke="currentColor"
        strokeWidth="6"
        opacity="0.35"
      />
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="8"
        strokeLinecap="square"
        strokeLinejoin="miter"
      >
        <path d="M84 52 V188" />
        <path d="M84 64 H148 C164 64 176 76 176 92 V148 C176 164 164 176 148 176 H84" />
        <path d="M176 104 L210 72" />
        <path d="M176 132 L214 168" />
      </g>
      <g fill="currentColor">
        <circle cx="84" cy="52" r="6" />
        <circle cx="176" cy="104" r="6" />
        <circle cx="210" cy="72" r="5" />
        <circle cx="214" cy="168" r="5" />
        <circle cx="148" cy="176" r="6" />
      </g>
    </svg>
  );
}
