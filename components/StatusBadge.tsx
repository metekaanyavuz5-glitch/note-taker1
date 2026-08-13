import type { MeetingStatus } from "@/lib/types";

const CONFIG: Record<
  MeetingStatus,
  { label: string; color: string; pulse: boolean }
> = {
  recording: { label: "Kayıtta", color: "var(--color-rec-500)", pulse: true },
  uploaded: { label: "Kuyrukta", color: "var(--color-amber-400)", pulse: false },
  transcribing: { label: "Yazıya dökülüyor", color: "var(--color-amber-400)", pulse: true },
  analyzing: { label: "Notlar çıkarılıyor", color: "var(--color-amber-400)", pulse: true },
  ready: { label: "Hazır", color: "var(--color-radium-500)", pulse: false },
  error: { label: "Hata", color: "var(--color-rec-500)", pulse: false },
};

export function StatusBadge({ status }: { status: MeetingStatus }) {
  const cfg = CONFIG[status];
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-panel-800 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-cream-200/80 ring-1 ring-white/5">
      <span
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${cfg.pulse ? "animate-rec-pulse" : ""}`}
        style={{ background: cfg.color, boxShadow: `0 0 6px ${cfg.color}` }}
      />
      {cfg.label}
    </span>
  );
}
