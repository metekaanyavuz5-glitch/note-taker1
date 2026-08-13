"use client";

import type { TodoItem } from "@/lib/types";
import { formatDueDate } from "@/lib/format";
import { jumpToSegment } from "@/lib/jumpToSegment";

export function TodoPanel({
  meetingId,
  todos,
  onChange,
}: {
  meetingId: string;
  todos: TodoItem[];
  onChange: (todos: TodoItem[]) => void;
}) {
  async function toggle(todo: TodoItem) {
    const next = todos.map((t) => (t.id === todo.id ? { ...t, done: !t.done } : t));
    onChange(next);
    await fetch(`/api/meetings/${meetingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ todoUpdate: { id: todo.id, patch: { done: !todo.done } } }),
    });
  }

  if (todos.length === 0) {
    return (
      <p className="text-sm text-cream-200/40">Bu toplantıdan çıkarılmış bir görev yok.</p>
    );
  }

  return (
    <ul className="space-y-2">
      {todos.map((todo) => (
        <li
          key={todo.id}
          className="paper flex items-start gap-3 rounded-lg px-4 py-3 shadow-[var(--shadow-card)]"
        >
          <button
            onClick={() => toggle(todo)}
            aria-label={todo.done ? "Görevi geri al" : "Görevi tamamla"}
            className="mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[4px] border transition"
            style={{
              borderColor: todo.done ? "var(--color-radium-500)" : "var(--color-cream-ink-soft)",
              background: todo.done ? "var(--color-radium-500)" : "transparent",
            }}
          >
            {todo.done && (
              <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
                <path
                  d="M2 5.5 4.3 8 9 2.5"
                  stroke="var(--color-cream-50)"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </button>

          <div className="min-w-0 flex-1">
            <p
              className={`text-sm text-cream-ink ${todo.done ? "text-cream-ink-soft line-through decoration-cream-ink-soft/60" : ""}`}
            >
              {todo.text}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {todo.owner && (
                <span className="rounded-full bg-panel-900/[0.06] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-cream-ink-soft">
                  {todo.owner}
                </span>
              )}
              {(todo.dueDate || todo.dueText) && (
                <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-amber-600">
                  {todo.dueDate ? formatDueDate(todo.dueDate) : todo.dueText}
                </span>
              )}
              {todo.sourceSegmentIndex !== null && (
                <button
                  onClick={() => jumpToSegment(todo.sourceSegmentIndex!)}
                  className="font-mono text-[10px] uppercase tracking-wide text-cream-ink-soft/50 underline decoration-dotted underline-offset-2 hover:text-cream-ink"
                >
                  transkripte git
                </button>
              )}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
