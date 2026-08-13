"use client";

import type { Speaker, TranscriptSegment } from "@/lib/types";
import { formatTimestamp } from "@/lib/format";

const TINTS = ["bg-black/0", "bg-black/[0.025]"];

export function TranscriptPanel({
  meetingId,
  segments,
  speakers,
  onSpeakersChange,
}: {
  meetingId: string;
  segments: TranscriptSegment[];
  speakers: Speaker[];
  onSpeakersChange: (speakers: Speaker[]) => void;
}) {
  const labelOf = new Map(speakers.map((s) => [s.id, s.label]));
  const speakerOrder = new Map(speakers.map((s, i) => [s.id, i]));

  async function renameSpeaker(speakerId: string) {
    const current = labelOf.get(speakerId) ?? speakerId;
    const next = window.prompt("Konuşmacı adı:", current);
    if (!next || next.trim() === "" || next === current) return;
    const updated = speakers.map((s) => (s.id === speakerId ? { ...s, label: next.trim() } : s));
    onSpeakersChange(updated);
    await fetch(`/api/meetings/${meetingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ speakers: updated }),
    });
  }

  return (
    <div className="paper max-h-[32rem] space-y-0.5 overflow-y-auto rounded-lg px-5 py-4 shadow-[var(--shadow-card)] sm:px-6">
      {segments.map((seg, i) => {
        const tintIndex = (speakerOrder.get(seg.speaker) ?? 0) % TINTS.length;
        return (
          <div
            id={`seg-${i}`}
            key={i}
            className={`scroll-mt-24 rounded-md px-3 py-2 ${TINTS[tintIndex]}`}
          >
            <div className="mb-0.5 flex items-baseline gap-2">
              <button
                onClick={() => renameSpeaker(seg.speaker)}
                className="text-[13px] font-semibold text-cream-ink hover:underline decoration-dotted underline-offset-2"
              >
                {labelOf.get(seg.speaker) ?? seg.speaker}
              </button>
              <span className="tabular font-mono text-[11px] text-cream-ink-soft/60">
                {formatTimestamp(seg.start)}
              </span>
            </div>
            <p className="text-[14px] leading-relaxed text-cream-ink/90">{seg.text}</p>
          </div>
        );
      })}
    </div>
  );
}
