type IconProps = { className?: string };

const base = {
  viewBox: "0 0 32 32",
  fill: "none",
  stroke: "#FFFFFF",
  strokeWidth: 2.2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

export function EvidenceIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M16 4 5.5 8v7.5C5.5 22 10 26 16 28c6-2 10.5-6 10.5-12.5V8L16 4Z" />
      <path d="m11 15.5 4 4 6.5-7" stroke="#D80B0B" strokeWidth={3} />
    </svg>
  );
}

export function HousingIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M16 5v22M9 27h14M6 9h20" />
      <path
        d="m7 10-4.5 9a4.5 4.5 0 0 0 9 0L7 10ZM25 10l-4.5 9a4.5 4.5 0 0 0 9 0L25 10Z"
        fill="#D80B0B"
        stroke="#D80B0B"
      />
      <circle cx="16" cy="5" r="1.5" fill="#FFFFFF" />
    </svg>
  );
}

export function PrivacyIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <rect x="6" y="14" width="20" height="14" rx="3" />
      <path d="M10 14v-3.500a6 6 0 0 1 12 0V14" />
      <path d="M16 19.500v3.500" stroke="#D80B0B" strokeWidth={3} />
    </svg>
  );
}

export function SupportIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M5 18v-3a11 11 0 0 1 22 0v3M27 22c0 4-4 5.500-10 5.500" />
      <rect
        x="3.500"
        y="16"
        width="6"
        height="10"
        rx="2.500"
        fill="#D80B0B"
        stroke="#D80B0B"
      />
      <rect
        x="22.500"
        y="16"
        width="6"
        height="10"
        rx="2.500"
        fill="#D80B0B"
        stroke="#D80B0B"
      />
    </svg>
  );
}
