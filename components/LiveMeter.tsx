const SEGMENT_COUNT = 18;

function segmentColor(index: number): string {
  if (index < 11) return "var(--color-radium-500)";
  if (index < 15) return "var(--color-amber-400)";
  return "var(--color-rec-500)";
}

interface LiveMeterProps {
  label: string;
  level: number; // 0..1
  active: boolean;
}

export function LiveMeter({ label, level, active }: LiveMeterProps) {
  const lit = active ? Math.round(Math.min(1, level) * SEGMENT_COUNT) : 0;

  return (
    <div className="rounded-lg bg-cream-100 px-3 py-2.5 shadow-[var(--shadow-panel)]">
      <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-cream-ink-soft">
        <span>{label}</span>
        <span className="tabular">{active ? String(Math.round(level * 100)).padStart(3, "0") : "—"}</span>
      </div>
      <div className="flex h-5 items-end gap-[2px] rounded-sm bg-black/[0.06] p-1 shadow-[var(--shadow-well)]">
        {Array.from({ length: SEGMENT_COUNT }).map((_, i) => {
          const isLit = i < lit;
          return (
            <div
              key={i}
              className="flex-1 rounded-[1px] transition-[opacity,transform] duration-75"
              style={{
                height: `${38 + (i / SEGMENT_COUNT) * 62}%`,
                background: isLit ? segmentColor(i) : "var(--color-cream-ink)",
                opacity: isLit ? 1 : 0.09,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
