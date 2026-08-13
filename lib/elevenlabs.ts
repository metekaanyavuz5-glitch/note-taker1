import type { Speaker, TranscriptSegment } from "./types";

const ELEVENLABS_STT_URL = "https://api.elevenlabs.io/v1/speech-to-text";

interface ElevenLabsWord {
  text: string;
  type: "word" | "spacing" | "audio_event";
  start: number | null;
  end: number | null;
  speaker_id?: string;
}

interface ElevenLabsSttResponse {
  language_code: string;
  language_probability?: number;
  text: string;
  words: ElevenLabsWord[];
}

export class TranscriptionError extends Error {
  constructor(
    message: string,
    public status?: number,
  ) {
    super(message);
    this.name = "TranscriptionError";
  }
}

/**
 * Bir ses dosyasını ElevenLabs Scribe (scribe_v2) ile Türkçe olarak
 * transkribe eder; konuşmacı ayrımı ve kelime bazlı zaman damgası ister,
 * ardından konuşmacı ve boşluğa göre okunabilir segmentlere gruplar.
 *
 * `keyterms`: toplantıya özgü isim/jargon listesi (şirket adı, ürün adı,
 * kişi adları) — ASR'ın özel isimleri yanlış yazması en büyük Türkçe
 * doğruluk problemi olduğu için verilirse modele iletilir.
 */
export async function transcribeAudio(
  fileBuffer: Buffer,
  filename: string,
  mimeType: string,
  keyterms: string[] = [],
): Promise<{ segments: TranscriptSegment[]; speakers: Speaker[]; rawText: string }> {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    throw new TranscriptionError(
      "ELEVENLABS_API_KEY tanımlı değil. .env.local dosyasına ekleyin.",
    );
  }

  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(fileBuffer)], { type: mimeType }), filename);
  form.append("model_id", "scribe_v2");
  form.append("language_code", "tr");
  form.append("diarize", "true");
  form.append("timestamps_granularity", "word");
  form.append("tag_audio_events", "false");
  if (keyterms.length > 0) {
    form.append("keyterms", JSON.stringify(keyterms.slice(0, 1000)));
  }

  const res = await fetch(ELEVENLABS_STT_URL, {
    method: "POST",
    headers: { "xi-api-key": apiKey },
    body: form,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new TranscriptionError(
      `ElevenLabs transkripsiyon hatası (${res.status}): ${errText.slice(0, 500)}`,
      res.status,
    );
  }

  const data = (await res.json()) as ElevenLabsSttResponse;
  const { segments, speakers } = groupWordsIntoSegments(data.words);

  return { segments, speakers, rawText: data.text };
}

const SEGMENT_GAP_SECONDS = 1.6;

function groupWordsIntoSegments(words: ElevenLabsWord[]): {
  segments: TranscriptSegment[];
  speakers: Speaker[];
} {
  const segments: TranscriptSegment[] = [];
  const speakerIds = new Set<string>();

  let current: TranscriptSegment | null = null;

  for (const w of words) {
    if (w.type === "audio_event") continue;
    const speaker = w.speaker_id ?? "speaker_0";
    speakerIds.add(speaker);

    if (w.type === "spacing") {
      if (current) current.text += " ";
      continue;
    }

    const start: number = w.start ?? current?.end ?? 0;
    const end: number = w.end ?? start;

    const gapTooBig = current && start - current.end > SEGMENT_GAP_SECONDS;
    const speakerChanged = current && current.speaker !== speaker;

    if (!current || speakerChanged || gapTooBig) {
      if (current) {
        current.text = current.text.trim();
        segments.push(current);
      }
      current = { speaker, start, end, text: w.text };
    } else {
      current.text += w.text;
      current.end = end;
    }
  }

  if (current) {
    current.text = current.text.trim();
    segments.push(current);
  }

  const speakers: Speaker[] = Array.from(speakerIds)
    .sort()
    .map((id, i) => ({ id, label: `Konuşmacı ${i + 1}` }));

  return { segments: segments.filter((s) => s.text.length > 0), speakers };
}
