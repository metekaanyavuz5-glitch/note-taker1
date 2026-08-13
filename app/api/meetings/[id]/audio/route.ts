import { NextRequest, NextResponse } from "next/server";
import { after } from "next/server";
import { getMeeting, saveAudioFile, saveMeeting } from "@/lib/store";
import { transcribeAudio, TranscriptionError } from "@/lib/elevenlabs";
import { analyzeMeeting } from "@/lib/anthropic";
import { checkRateLimit, getClientIp } from "@/lib/ratelimit";
import { storageErrorResponse } from "@/lib/apiError";

export const runtime = "nodejs";
// Vercel'de fonksiyon süresi plana göre sınırlıdır (Hobby: Fluid Compute ile ~300sn).
// `after()` ile devam eden arka plan işlemesi de bu sürenin içinde sayılır — çok uzun
// toplantı kayıtlarında transkripsiyon+analiz bu süreyi aşarsa işlem "transcribing"/
// "analyzing" durumunda takılı kalabilir. README'de bu sınırlama not edildi.
export const maxDuration = 300;

function extensionFor(mime: string, fallbackName: string): string {
  const fromName = fallbackName.split(".").pop();
  if (fromName && fromName.length <= 5) return fromName;
  if (mime.includes("webm")) return "webm";
  if (mime.includes("mp4")) return "mp4";
  if (mime.includes("mpeg") || mime.includes("mp3")) return "mp3";
  if (mime.includes("wav")) return "wav";
  if (mime.includes("ogg")) return "ogg";
  return "webm";
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const rate = await checkRateLimit("audio", getClientIp(req));
  if (rate.limited) {
    return NextResponse.json(
      { error: "Çok fazla kayıt işlendi. Lütfen bir süre sonra tekrar dene." },
      { status: 429 },
    );
  }

  const { id } = await params;

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Ses dosyası bulunamadı." }, { status: 400 });
  }

  let meeting;
  let buffer: Buffer;
  let contentType: string;
  try {
    meeting = await getMeeting(id);
    if (!meeting) {
      return NextResponse.json({ error: "Toplantı bulunamadı." }, { status: 404 });
    }

    buffer = Buffer.from(await file.arrayBuffer());
    const ext = extensionFor(file.type, file.name ?? "kayit");
    contentType = file.type || "audio/webm";
    const audioUrl = await saveAudioFile(id, ext, buffer, contentType);

    meeting.audioUrl = audioUrl;
    meeting.status = "transcribing";
    meeting.error = null;
    await saveMeeting(meeting);
  } catch (err) {
    return storageErrorResponse(err);
  }

  // Yanıtı hemen döndür; işleme yanıt gönderildikten sonra arka planda devam eder.
  after(() => runPipeline(id, buffer, file.name ?? "kayit", contentType));

  return NextResponse.json({ meeting });
}

async function runPipeline(
  meetingId: string,
  audioBuffer: Buffer,
  filename: string,
  mimeType: string,
) {
  try {
    const { segments, speakers } = await transcribeAudio(audioBuffer, filename, mimeType);

    let meeting = await getMeeting(meetingId);
    if (!meeting) return;

    meeting.transcript = segments;
    meeting.speakers = speakers;
    meeting.durationSec = segments.length > 0 ? segments[segments.length - 1].end : 0;
    meeting.status = "analyzing";
    await saveMeeting(meeting);

    const referenceDate = meeting.createdAt.slice(0, 10);
    const { notes, todos, speakerNames } = await analyzeMeeting(segments, speakers, referenceDate);

    meeting = await getMeeting(meetingId);
    if (!meeting) return;

    // Claude'un çıkardığı gerçek isimlerle konuşmacı etiketlerini güncelle.
    const nameMap = new Map(speakerNames.map((s) => [s.speakerId, s.name]));
    meeting.speakers = meeting.speakers.map((sp) => {
      const inferred = nameMap.get(sp.label) ?? nameMap.get(sp.id);
      return inferred ? { ...sp, label: inferred } : sp;
    });

    meeting.notes = notes;
    meeting.todos = todos;
    meeting.status = "ready";
    await saveMeeting(meeting);
  } catch (err) {
    const meeting = await getMeeting(meetingId);
    if (!meeting) return;
    meeting.status = "error";
    meeting.error =
      err instanceof TranscriptionError
        ? err.message
        : err instanceof Error
          ? err.message
          : "Bilinmeyen bir hata oluştu.";
    await saveMeeting(meeting);
  }
}
