interface VuIconProps {
  size?: number;
  animated?: boolean;
  className?: string;
}

/**
 * Dekoratif analog VU-metre kadranı. Canlı ses seviyesini göstermez; marka
 * aksanı ve boşta bekleme ambiyansı için kullanılır. Gerçek seviye göstergesi
 * için LiveMeter bileşenine bakın.
 */
export function VuIcon({ size = 40, animated = true, className = "" }: VuIconProps) {
  return (
    <svg
      width={size}
      height={size * 0.78}
      viewBox="0 0 48 38"
      className={className}
      aria-hidden="true"
    >
      <rect x="0.5" y="0.5" width="47" height="37" rx="4" fill="var(--color-cream-100)" />
      <rect
        x="0.5"
        y="0.5"
        width="47"
        height="37"
        rx="4"
        fill="none"
        stroke="var(--color-panel-700)"
        strokeWidth="1"
      />
      <path
        d="M 6 32 A 18 18 0 0 1 42 32"
        fill="none"
        stroke="var(--color-panel-400)"
        strokeWidth="1"
        opacity="0.5"
      />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => {
        const angle = -90 + (i / 6) * 100 - 10;
        const rad = (angle * Math.PI) / 180;
        const x1 = 24 + Math.cos(rad) * 16;
        const y1 = 32 + Math.sin(rad) * 16;
        const x2 = 24 + Math.cos(rad) * 13;
        const y2 = 32 + Math.sin(rad) * 13;
        const hot = i >= 5;
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={hot ? "var(--color-rec-500)" : "var(--color-cream-ink-soft)"}
            strokeWidth="1"
          />
        );
      })}
      <g
        className={animated ? "needle-sweep" : ""}
        style={{ ["--needle-rest" as string]: "-38deg", ["--needle-peak" as string]: "28deg" }}
      >
        <line
          x1="24"
          y1="32"
          x2="24"
          y2="14"
          stroke="var(--color-panel-900)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </g>
      <circle cx="24" cy="32" r="1.6" fill="var(--color-panel-900)" />
    </svg>
  );
}
