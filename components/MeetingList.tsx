"use client";

import { useEffect, useRef, useState } from "react";
import type { MeetingSummaryListItem } from "@/lib/types";
import { MeetingCard } from "./MeetingCard";

const ACTIVE_STATUSES = new Set(["recording", "uploaded", "transcribing", "analyzing"]);

export function MeetingList() {
  const [meetings, setMeetings] = useState<MeetingSummaryListItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pollRef = useRef<number | null>(null);

  async function load() {
    try {
      const res = await fetch("/api/meetings");
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Toplantılar yüklenemedi.");
        return;
      }
      setError(null);
      setMeetings(data.meetings);
    } catch {
      setError("Sunucuya ulaşılamadı.");
    }
  }

  useEffect(() => {
    load();
    return () => {
      if (pollRef.current) window.clearInterval(pollRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!meetings) return;
    const hasActive = meetings.some((m) => ACTIVE_STATUSES.has(m.status));
    if (hasActive && !pollRef.current) {
      pollRef.current = window.setInterval(load, 3000);
    } else if (!hasActive && pollRef.current) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, [meetings]);

  function handleDeleted(id: string) {
    setMeetings((prev) => prev?.filter((m) => m.id !== id) ?? null);
  }

  if (error) {
    return (
      <div className="rounded-[var(--radius-panel)] bg-rec-500/10 px-4 py-3 text-sm text-rec-400 ring-1 ring-rec-500/30">
        {error}
      </div>
    );
  }

  if (meetings === null) {
    return (
      <div className="space-y-2.5">
        {[0, 1].map((i) => (
          <div key={i} className="h-[68px] animate-pulse rounded-lg bg-panel-800/60" />
        ))}
      </div>
    );
  }

  if (meetings.length === 0) {
    return (
      <div className="paper flex flex-col items-center gap-2 rounded-lg py-14 text-center shadow-[var(--shadow-card)]">
        <p className="font-medium text-cream-ink">Kütük henüz boş</p>
        <p className="max-w-xs text-sm text-cream-ink-soft">
          İlk toplantını kaydet veya bir ses dosyası yükle — burada listelenecek.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {meetings.map((m) => (
        <MeetingCard key={m.id} meeting={m} onDeleted={handleDeleted} />
      ))}
    </div>
  );
}
