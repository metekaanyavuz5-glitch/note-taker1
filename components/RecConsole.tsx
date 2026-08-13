"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAudioCapture } from "@/hooks/useAudioCapture";
import { LiveMeter } from "./LiveMeter";
import { formatDuration } from "@/lib/format";

type Mode = "live" | "upload";

export function RecConsole() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("live");
  const [title, setTitle] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const capture = useAudioCapture();

  async function createAndUpload(blob: Blob, filename: string) {
    setUploading(true);
    setUploadError(null);
    try {
      const createRes = await fetch("/api/meetings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim() || defaultTitle() }),
      });
      if (!createRes.ok) throw new Error("Toplantı oluşturulamadı.");
      const { meeting } = await createRes.json();

      const form = new FormData();
      form.append("file", blob, filename);
      const audioRes = await fetch(`/api/meetings/${meeting.id}/audio`, {
        method: "POST",
        body: form,
      });
      if (!audioRes.ok) {
        const data = await audioRes.json().catch(() => ({}));
        throw new Error(data.error ?? "Ses dosyası yüklenemedi.");
      }

      router.push(`/toplanti/${meeting.id}`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Bir şeyler ters gitti.");
      setUploading(false);
    }
  }

  async function handleStop() {
    const blob = await capture.stop();
    await createAndUpload(blob, `${title.trim() || "kayit"}.webm`);
    capture.reset();
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) createAndUpload(file, file.name);
  }

  const isRecording = capture.status === "recording";
  const isRequesting = capture.status === "requesting";

  return (
    <div className="brushed rounded-[var(--radius-panel)] bg-panel-850 p-5 shadow-[var(--shadow-panel)] ring-1 ring-black/40 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className={`h-2.5 w-2.5 rounded-full ${isRecording ? "animate-rec-pulse" : ""}`}
            style={{
              background: isRecording ? "var(--color-rec-500)" : "var(--color-panel-600)",
              boxShadow: isRecording ? "0 0 10px var(--color-rec-500)" : "none",
            }}
          />
          <span className="font-mono text-xs uppercase tracking-[0.18em] text-cream-200/60">
            {isRecording ? "REC" : "Hazır"}
          </span>
          <span className="tabular font-mono text-sm text-cream-100/90">
            {formatDuration(capture.elapsedSec)}
          </span>
        </div>

        {capture.status === "idle" && (
          <div className="flex gap-1 rounded-full bg-panel-900 p-1 ring-1 ring-white/5">
            <TabButton active={mode === "live"} onClick={() => setMode("live")}>
              Kaydet
            </TabButton>
            <TabButton active={mode === "upload"} onClick={() => setMode("upload")}>
              Dosya Yükle
            </TabButton>
          </div>
        )}
      </div>

      {capture.status === "idle" && (
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Toplantı başlığı (örn. Ürün senkron toplantısı)"
          className="mb-5 w-full rounded-lg border border-panel-700 bg-panel-900 px-4 py-2.5 text-sm text-cream-100 placeholder:text-cream-200/30 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/40"
        />
      )}

      {mode === "live" && (
        <div className="space-y-4">
          {(isRecording || isRequesting) && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <LiveMeter label="Sekme sesi" level={capture.tabLevel} active={isRecording} />
              <LiveMeter label="Mikrofon" level={capture.micLevel} active={isRecording} />
            </div>
          )}

          {isRecording && !capture.hasTabAudio && (
            <p className="rounded-md bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
              Sekme sesi paylaşılmadı — yalnızca mikrofon kaydediliyor. Google Meet/Zoom sesini de
              kaydetmek için paylaşım penceresinde &ldquo;Sekme sesini paylaş&rdquo; kutusunu işaretle.
            </p>
          )}

          {capture.status === "error" && capture.error && (
            <p className="rounded-md bg-rec-500/10 px-3 py-2 text-xs text-rec-400">
              {capture.error}
            </p>
          )}

          <div className="flex items-center gap-3">
            {capture.status === "idle" || capture.status === "error" ? (
              <button
                onClick={capture.start}
                className="group flex items-center gap-2.5 rounded-full bg-rec-500 px-5 py-2.5 text-sm font-medium text-cream-50 shadow-[0_0_0_3px_rgba(214,69,69,0.15)] transition hover:bg-rec-400 active:scale-[0.98]"
              >
                <span className="h-2.5 w-2.5 rounded-full bg-cream-50" />
                Kayda başla
              </button>
            ) : isRequesting ? (
              <span className="text-sm text-cream-200/60">
                Sekme ve mikrofon izni bekleniyor…
              </span>
            ) : isRecording ? (
              <button
                onClick={handleStop}
                disabled={uploading}
                className="flex items-center gap-2.5 rounded-full bg-panel-700 px-5 py-2.5 text-sm font-medium text-cream-100 ring-1 ring-white/10 transition hover:bg-panel-600 active:scale-[0.98] disabled:opacity-50"
              >
                <span className="h-2.5 w-2.5 rounded-[2px] bg-cream-100" />
                Kaydı bitir
              </button>
            ) : (
              <span className="text-sm text-amber-300">Yükleniyor…</span>
            )}
          </div>

          <p className="text-xs leading-relaxed text-cream-200/40">
            Google Meet veya Zoom sekmesini paylaş, sonra mikrofon izni ver — ikisi de tek kayda
            miksleniyor.
          </p>
        </div>
      )}

      {mode === "upload" && (
        <div className="space-y-3">
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-panel-600 bg-panel-900/60 py-10 text-center transition hover:border-amber-500/60 hover:bg-panel-900 disabled:opacity-50"
          >
            <span className="text-sm font-medium text-cream-100">
              {uploading ? "Yükleniyor…" : "Ses veya video dosyası seç"}
            </span>
            <span className="text-xs text-cream-200/40">MP3, WAV, M4A, MP4, WEBM</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,video/*"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>
      )}

      {uploadError && (
        <p className="mt-3 rounded-md bg-rec-500/10 px-3 py-2 text-xs text-rec-400">
          {uploadError}
        </p>
      )}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
        active
          ? "bg-amber-400 text-panel-950"
          : "text-cream-200/50 hover:text-cream-200/80"
      }`}
    >
      {children}
    </button>
  );
}

function defaultTitle(): string {
  const now = new Date();
  return `Toplantı — ${now.toLocaleDateString("tr-TR", { day: "numeric", month: "long" })}`;
}
