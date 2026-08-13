"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Meeting } from "@/lib/types";
import { formatDate, formatDuration } from "@/lib/format";
import { StatusBadge } from "./StatusBadge";
import { VuIcon } from "./VuIcon";
import { TodoPanel } from "./TodoPanel";
import { NotesPanel } from "./NotesPanel";
import { TranscriptPanel } from "./TranscriptPanel";
import { ChatPanel } from "./ChatPanel";

const PROCESSING = new Set(["uploaded", "transcribing", "analyzing", "recording"]);

const PROCESSING_LABEL: Record<string, string> = {
  recording: "Kayıt devam ediyor…",
  uploaded: "Ses dosyası alındı, sıraya kondu…",
  transcribing: "Türkçe olarak yazıya dökülüyor…",
  analyzing: "Notlar ve görevler çıkarılıyor…",
};

export function MeetingDetailClient({ id }: { id: string }) {
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [titleDraft, setTitleDraft] = useState("");
  const [editingTitle, setEditingTitle] = useState(false);
  const pollRef = useRef<number | null>(null);

  async function load() {
    try {
      const res = await fetch(`/api/meetings/${id}`);
      if (res.status === 404) {
        setNotFound(true);
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLoadError(data.error ?? "Toplantı yüklenemedi.");
        return;
      }
      setLoadError(null);
      setMeeting(data.meeting);
      setTitleDraft(data.meeting.title);
    } catch {
      setLoadError("Sunucuya ulaşılamadı.");
    }
  }

  useEffect(() => {
    load();
    return () => {
      if (pollRef.current) window.clearInterval(pollRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (!meeting) return;
    const active = PROCESSING.has(meeting.status);
    if (active && !pollRef.current) {
      pollRef.current = window.setInterval(load, 2500);
    } else if (!active && pollRef.current) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meeting?.status]);

  async function saveTitle() {
    setEditingTitle(false);
    const trimmed = titleDraft.trim();
    if (!meeting || !trimmed || trimmed === meeting.title) return;
    setMeeting({ ...meeting, title: trimmed });
    await fetch(`/api/meetings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: trimmed }),
    });
  }

  if (notFound) {
    return (
      <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-3 px-5 text-center">
        <p className="text-cream-100">Bu toplantı bulunamadı.</p>
        <Link href="/" className="text-sm text-amber-400 hover:underline">
          Kütüğe dön
        </Link>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-3 px-5 text-center">
        <p className="text-rec-400">{loadError}</p>
        <Link href="/" className="text-sm text-amber-400 hover:underline">
          Kütüğe dön
        </Link>
      </main>
    );
  }

  if (!meeting) {
    return (
      <main className="mx-auto min-h-screen max-w-3xl px-5 py-10">
        <div className="h-24 animate-pulse rounded-lg bg-panel-800/60" />
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-5 py-10 sm:py-14">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1.5 text-xs text-cream-200/45 hover:text-cream-200/80"
      >
        ← Kütüğe dön
      </Link>

      <header className="mb-8">
        <div className="mb-2 flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
          {editingTitle ? (
            <input
              autoFocus
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={saveTitle}
              onKeyDown={(e) => e.key === "Enter" && saveTitle()}
              className="w-full min-w-0 flex-1 rounded-md border border-panel-600 bg-panel-900 px-2 py-1 text-xl font-semibold text-cream-50 outline-none focus:border-amber-500"
            />
          ) : (
            <h1
              onClick={() => setEditingTitle(true)}
              className="min-w-0 flex-1 cursor-text break-words text-xl font-semibold tracking-tight text-cream-50"
            >
              {meeting.title}
            </h1>
          )}
          <span className="shrink-0">
            <StatusBadge status={meeting.status} />
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-cream-200/40">
          <span>{formatDate(meeting.createdAt)}</span>
          {meeting.durationSec !== null && (
            <>
              <span aria-hidden>·</span>
              <span className="tabular">{formatDuration(meeting.durationSec)}</span>
            </>
          )}
          {meeting.speakers.length > 0 && (
            <>
              <span aria-hidden>·</span>
              <span>{meeting.speakers.length} konuşmacı</span>
            </>
          )}
        </div>
      </header>

      {meeting.audioUrl && (
        <div className="mb-8 flex items-center gap-3 rounded-[var(--radius-panel)] bg-panel-850 px-4 py-3 shadow-[var(--shadow-panel)] ring-1 ring-black/40">
          <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-cream-200/40">
            Orijinal kayıt
          </span>
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          <audio controls preload="none" src={meeting.audioUrl} className="h-8 w-full min-w-0" />
        </div>
      )}

      {PROCESSING.has(meeting.status) && (
        <div className="brushed flex items-center gap-4 rounded-[var(--radius-panel)] bg-panel-850 p-6 shadow-[var(--shadow-panel)] ring-1 ring-black/40">
          <VuIcon size={44} />
          <div>
            <p className="text-sm text-cream-100">{PROCESSING_LABEL[meeting.status]}</p>
            <p className="mt-0.5 text-xs text-cream-200/40">
              Bu birkaç dakika sürebilir, sayfa otomatik güncellenecek.
            </p>
          </div>
        </div>
      )}

      {meeting.status === "error" && (
        <div className="rounded-[var(--radius-panel)] bg-rec-500/10 p-6 ring-1 ring-rec-500/30">
          <p className="text-sm font-medium text-rec-400">İşlem başarısız oldu</p>
          <p className="mt-1 text-sm text-cream-200/60">{meeting.error}</p>
        </div>
      )}

      {meeting.status === "ready" && meeting.notes && meeting.transcript && (
        <div className="space-y-8">
          <section>
            <h2 className="mb-3 font-mono text-xs uppercase tracking-[0.16em] text-cream-200/40">
              Görevler
            </h2>
            <TodoPanel
              meetingId={id}
              todos={meeting.todos}
              onChange={(todos) => setMeeting({ ...meeting, todos })}
            />
          </section>

          <section>
            <h2 className="mb-3 font-mono text-xs uppercase tracking-[0.16em] text-cream-200/40">
              Notlar
            </h2>
            <NotesPanel notes={meeting.notes} />
          </section>

          <section>
            <h2 className="mb-3 font-mono text-xs uppercase tracking-[0.16em] text-cream-200/40">
              Transkript
            </h2>
            <TranscriptPanel
              meetingId={id}
              segments={meeting.transcript}
              speakers={meeting.speakers}
              onSpeakersChange={(speakers) => setMeeting({ ...meeting, speakers })}
            />
          </section>

          <section>
            <ChatPanel
              meetingId={id}
              chat={meeting.chat}
              segments={meeting.transcript}
              onChange={(chat) => setMeeting({ ...meeting, chat })}
            />
          </section>
        </div>
      )}
    </main>
  );
}
