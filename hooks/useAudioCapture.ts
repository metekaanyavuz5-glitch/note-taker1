"use client";

import { useCallback, useRef, useState } from "react";

export type CaptureStatus = "idle" | "requesting" | "recording" | "stopped" | "error";

interface CaptureState {
  status: CaptureStatus;
  error: string | null;
  elapsedSec: number;
  tabLevel: number; // 0..1
  micLevel: number; // 0..1
  hasTabAudio: boolean;
}

function pickMimeType(): string {
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(c)) {
      return c;
    }
  }
  return "audio/webm";
}

/**
 * Sekme sesini (getDisplayMedia) ve mikrofonu (getUserMedia) Web Audio API ile
 * miksleyip tek bir MediaRecorder akışına kaydeder. İki kanal için de ayrı
 * AnalyserNode üzerinden canlı seviye (VU) okuması sağlar.
 */
export function useAudioCapture() {
  const [state, setState] = useState<CaptureState>({
    status: "idle",
    error: null,
    elapsedSec: 0,
    tabLevel: 0,
    micLevel: 0,
    hasTabAudio: true,
  });

  const audioCtxRef = useRef<AudioContext | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const tracksRef = useRef<MediaStreamTrack[]>([]);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const tabAnalyserRef = useRef<AnalyserNode | null>(null);
  const micAnalyserRef = useRef<AnalyserNode | null>(null);
  const resolveRef = useRef<((blob: Blob) => void) | null>(null);

  const readLevels = useCallback(() => {
    const readOne = (analyser: AnalyserNode | null): number => {
      if (!analyser) return 0;
      const data = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteTimeDomainData(data);
      let sumSquares = 0;
      for (let i = 0; i < data.length; i++) {
        const norm = (data[i] - 128) / 128;
        sumSquares += norm * norm;
      }
      const rms = Math.sqrt(sumSquares / data.length);
      return Math.min(1, rms * 3.2);
    };

    const tabLevel = readOne(tabAnalyserRef.current);
    const micLevel = readOne(micAnalyserRef.current);
    setState((s) => ({ ...s, tabLevel, micLevel }));
    rafRef.current = requestAnimationFrame(readLevels);
  }, []);

  const cleanup = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (timerRef.current) window.clearInterval(timerRef.current);
    rafRef.current = null;
    timerRef.current = null;
    for (const t of tracksRef.current) {
      try {
        t.stop();
      } catch {
        /* noop */
      }
    }
    tracksRef.current = [];
    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      audioCtxRef.current.close().catch(() => {});
    }
    audioCtxRef.current = null;
    tabAnalyserRef.current = null;
    micAnalyserRef.current = null;
  }, []);

  const start = useCallback(async () => {
    setState((s) => ({ ...s, status: "requesting", error: null, elapsedSec: 0 }));

    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      });
      const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });

      const displayAudioTracks = displayStream.getAudioTracks();
      const hasTabAudio = displayAudioTracks.length > 0;

      // Video parçasını görüntülemiyoruz, sadece paylaşım oturumunu canlı
      // tutmak için stream'de bırakıyoruz; kapatınca paylaşım sonlanır.
      const videoTracks = displayStream.getVideoTracks();

      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      const dest = ctx.createMediaStreamDestination();

      if (hasTabAudio) {
        const tabSource = ctx.createMediaStreamSource(
          new MediaStream(displayAudioTracks),
        );
        const tabAnalyser = ctx.createAnalyser();
        tabAnalyser.fftSize = 512;
        tabSource.connect(tabAnalyser);
        tabAnalyser.connect(dest);
        tabAnalyserRef.current = tabAnalyser;
      }

      const micSource = ctx.createMediaStreamSource(micStream);
      const micAnalyser = ctx.createAnalyser();
      micAnalyser.fftSize = 512;
      micSource.connect(micAnalyser);
      micAnalyser.connect(dest);
      micAnalyserRef.current = micAnalyser;

      tracksRef.current = [...videoTracks, ...displayAudioTracks, ...micStream.getAudioTracks()];

      const mimeType = pickMimeType();
      const recorder = new MediaRecorder(dest.stream, { mimeType });
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        resolveRef.current?.(blob);
        resolveRef.current = null;
      };

      // Kullanıcı tarayıcının kendi "paylaşımı durdur" arayüzünden kapatırsa
      // kaydı da düzgün sonlandır.
      videoTracks[0]?.addEventListener("ended", () => {
        if (recorderRef.current && recorderRef.current.state === "recording") {
          recorderRef.current.stop();
        }
      });

      recorderRef.current = recorder;
      recorder.start(250);

      timerRef.current = window.setInterval(() => {
        setState((s) => ({ ...s, elapsedSec: s.elapsedSec + 1 }));
      }, 1000);

      setState((s) => ({ ...s, status: "recording", hasTabAudio }));
      rafRef.current = requestAnimationFrame(readLevels);
    } catch (err) {
      cleanup();
      setState((s) => ({
        ...s,
        status: "error",
        error:
          err instanceof Error
            ? mapCaptureError(err)
            : "Kayıt başlatılamadı, izinleri kontrol edin.",
      }));
    }
  }, [cleanup, readLevels]);

  const stop = useCallback((): Promise<Blob> => {
    return new Promise((resolve) => {
      resolveRef.current = resolve;
      setState((s) => ({ ...s, status: "stopped" }));
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      } else {
        resolve(new Blob(chunksRef.current));
      }
      cleanup();
    });
  }, [cleanup]);

  const reset = useCallback(() => {
    cleanup();
    setState({
      status: "idle",
      error: null,
      elapsedSec: 0,
      tabLevel: 0,
      micLevel: 0,
      hasTabAudio: true,
    });
  }, [cleanup]);

  return { ...state, start, stop, reset };
}

function mapCaptureError(err: Error): string {
  if (err.name === "NotAllowedError") {
    return "Sekme paylaşımı veya mikrofon izni reddedildi. Kayda başlamak için ikisine de izin ver.";
  }
  if (err.name === "NotFoundError") {
    return "Mikrofon bulunamadı. Bir mikrofon bağlayıp tekrar dene.";
  }
  return `Kayıt başlatılamadı: ${err.message}`;
}
