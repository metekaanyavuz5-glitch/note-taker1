import type { MeetingNotes } from "@/lib/types";

export function NotesPanel({ notes }: { notes: MeetingNotes }) {
  return (
    <div className="paper space-y-5 rounded-lg px-5 py-5 shadow-[var(--shadow-card)] sm:px-6">
      <p className="text-[15px] leading-relaxed text-cream-ink">{notes.summary}</p>

      {notes.sections.length > 0 && (
        <div className="space-y-4 border-t border-cream-ink/10 pt-4">
          {notes.sections.map((section, i) => (
            <div key={i}>
              <h4 className="mb-1.5 font-mono text-xs uppercase tracking-[0.1em] text-cream-ink-soft">
                {section.title}
              </h4>
              <ul className="space-y-1">
                {section.bullets.map((b, j) => (
                  <li key={j} className="flex gap-2 text-sm leading-relaxed text-cream-ink">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-cream-ink-soft/50" />
                    {b}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
