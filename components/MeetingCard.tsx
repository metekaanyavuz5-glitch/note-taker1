"use client";

import Link from "next/link";
import { useState } from "react";
import type { MeetingSummaryListItem } from "@/lib/types";
import { formatDate, formatDuration } from "@/lib/format";
import { StatusBadge } from "./StatusBadge";

const BORDER_COLOR: Record<MeetingSummaryListItem["status"], string> = {
  recording: "var(--color-rec-500)",
  uploaded: "var(--color-amber-400)",
  transcribing: "var(--color-amber-400)",
  analyzing: "var(--color-amber-400)",
  ready: "var(--color-radium-500)",
  error: "var(--color-rec-500)",
};

export function MeetingCard({
  meeting,
  onDeleted,
}: {
  meeting: MeetingSummaryListItem;
  onDeleted: (id: string) => void;
}) {
  const [deleting, setDeleting] = useState(false);

  async function handleDelete(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm(`"${meeting.title}" toplantısını silmek istediğine emin misin?`)) return;
    setDeleting(true);
    await fetch(`/api/meetings/${meeting.id}`, { method: "DELETE" });
    onDeleted(meeting.id);
  }

  return (
    <Link
      href={`/toplanti/${meeting.id}`}
      className="paper group relative flex items-center justify-between gap-4 rounded-lg py-4 pl-5 pr-4 shadow-[var(--shadow-card)] transition hover:-translate-y-0.5"
      style={{ borderLeft: `3px solid ${BORDER_COLOR[meeting.status]}` }}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2.5">
          <h3 className="truncate font-medium text-cream-ink">{meeting.title}</h3>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-cream-ink-soft">
          <span>{formatDate(meeting.createdAt)}</span>
          <span aria-hidden>·</span>
          <span className="tabular">{formatDuration(meeting.durationSec)}</span>
          {meeting.todoCount > 0 && (
            <>
              <span aria-hidden>·</span>
              <span className="tabular">
                {meeting.todoDoneCount}/{meeting.todoCount} görev
              </span>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <StatusBadge status={meeting.status} />
        <button
          onClick={handleDelete}
          disabled={deleting}
          aria-label="Toplantıyı sil"
          className="rounded-md p-1.5 text-cream-ink-soft/50 opacity-0 transition hover:bg-black/5 hover:text-rec-600 group-hover:opacity-100 disabled:opacity-30"
        >
          <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
            <path
              d="M2.5 4h10M5.5 4V2.5h4V4M4 4l.5 8.5a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1L11 4"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
    </Link>
  );
}
