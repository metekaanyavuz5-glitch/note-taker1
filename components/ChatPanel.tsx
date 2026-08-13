"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatTurn, TranscriptSegment } from "@/lib/types";
import { formatTimestamp } from "@/lib/format";
import { jumpToSegment } from "@/lib/jumpToSegment";

export function ChatPanel({
  meetingId,
  chat,
  segments,
  onChange,
}: {
  meetingId: string;
  chat: ChatTurn[];
  segments: TranscriptSegment[];
  onChange: (chat: ChatTurn[]) => void;
}) {
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [chat.length]);

  async function handleAsk(e: React.FormEvent) {
    e.preventDefault();
    const q = question.trim();
    if (!q || asking) return;
    setQuestion("");
    setError(null);
    setAsking(true);
    try {
      const res = await fetch(`/api/meetings/${meetingId}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Soru yanıtlanamadı.");
      onChange(data.chat);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bir şeyler ters gitti.");
    } finally {
      setAsking(false);
    }
  }

  return (
    <div className="brushed flex flex-col rounded-[var(--radius-panel)] bg-panel-850 shadow-[var(--shadow-panel)] ring-1 ring-black/40">
      <div className="flex items-center gap-2 border-b border-white/5 px-5 py-3.5">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-400" style={{ boxShadow: "0 0 6px var(--color-amber-400)" }} />
        <span className="font-mono text-xs uppercase tracking-[0.14em] text-cream-200/60">
          Notlara sor
        </span>
      </div>

      <div ref={scrollRef} className="max-h-80 space-y-3 overflow-y-auto px-5 py-4">
        {chat.length === 0 && (
          <p className="text-sm text-cream-200/35">
            Örn. &ldquo;Fiyatlandırma konusunda ne karar verdik?&rdquo; ya da &ldquo;Mert&apos;in
            görevleri neler?&rdquo;
          </p>
        )}
        {chat.map((turn) => (
          <div key={turn.id} className={turn.role === "user" ? "flex justify-end" : "flex justify-start"}>
            <div
              className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                turn.role === "user"
                  ? "bg-amber-400/90 text-panel-950"
                  : "bg-panel-800 text-cream-100 ring-1 ring-white/5"
              }`}
            >
              <p>{turn.content}</p>
              {turn.citations && turn.citations.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {turn.citations.map((c, i) => (
                    <button
                      key={i}
                      onClick={() => jumpToSegment(c.segmentIndex)}
                      className="rounded-full bg-black/20 px-2 py-0.5 font-mono text-[10px] text-cream-200/70 hover:bg-black/35 hover:text-cream-100"
                      title={c.quote}
                    >
                      {formatTimestamp(segments[c.segmentIndex]?.start ?? 0)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {asking && (
          <div className="flex justify-start">
            <div className="rounded-xl bg-panel-800 px-3.5 py-2.5 text-sm text-cream-200/50 ring-1 ring-white/5">
              düşünüyor…
            </div>
          </div>
        )}
      </div>

      {error && <p className="px-5 pb-1 text-xs text-rec-400">{error}</p>}

      <form onSubmit={handleAsk} className="flex items-center gap-2 border-t border-white/5 p-3">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Bir soru sor…"
          className="flex-1 rounded-lg bg-panel-900 px-3.5 py-2.5 text-sm text-cream-100 placeholder:text-cream-200/30 outline-none ring-1 ring-white/5 focus:ring-amber-500/40"
        />
        <button
          type="submit"
          disabled={asking || !question.trim()}
          className="rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-medium text-panel-950 transition hover:bg-amber-300 disabled:opacity-30"
        >
          Sor
        </button>
      </form>
    </div>
  );
}
