import { RecConsole } from "@/components/RecConsole";
import { MeetingList } from "@/components/MeetingList";
import { VuIcon } from "@/components/VuIcon";

export default function DashboardPage() {
  return (
    <main className="mx-auto min-h-screen max-w-3xl px-5 py-10 sm:py-14">
      <header className="mb-8 flex items-center gap-3">
        <VuIcon size={38} />
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-cream-50">Zapt</h1>
          <p className="text-xs text-cream-200/45">Türkçe toplantı konsolu</p>
        </div>
      </header>

      <section className="mb-10">
        <RecConsole />
      </section>

      <section>
        <h2 className="mb-3 font-mono text-xs uppercase tracking-[0.16em] text-cream-200/40">
          Kütük
        </h2>
        <MeetingList />
      </section>
    </main>
  );
}
