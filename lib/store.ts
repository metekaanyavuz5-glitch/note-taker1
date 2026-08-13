import { put, del, list, head, BlobNotFoundError } from "@vercel/blob";
import { randomUUID } from "crypto";
import type { Meeting, MeetingSummaryListItem } from "./types";

/**
 * Kalıcı depolama Vercel Blob üzerinde: toplantı kayıtları `meetings/<id>.json`,
 * ses dosyaları `audio/<id>.<uzantı>` olarak public blob'lar halinde tutulur.
 * Vercel'in serverless fonksiyonlarında dosya sistemi kalıcı olmadığı için
 * yerel `fs` yerine bu katman kullanılıyor — herkese açık bir demo deploy'u
 * için tasarlandı.
 */

function meetingPathname(id: string): string {
  return `meetings/${id}.json`;
}

export function newId(): string {
  return randomUUID();
}

async function writeMeeting(meeting: Meeting): Promise<void> {
  await put(meetingPathname(meeting.id), JSON.stringify(meeting), {
    access: "public",
    contentType: "application/json",
    allowOverwrite: true,
  });
}

export async function createMeeting(title: string): Promise<Meeting> {
  const now = new Date().toISOString();
  const meeting: Meeting = {
    id: newId(),
    title: title.trim() || "Adsız toplantı",
    createdAt: now,
    updatedAt: now,
    durationSec: null,
    status: "uploaded",
    error: null,
    audioUrl: null,
    speakers: [],
    transcript: null,
    notes: null,
    todos: [],
    chat: [],
  };
  await writeMeeting(meeting);
  return meeting;
}

export async function getMeeting(id: string): Promise<Meeting | null> {
  try {
    const meta = await head(meetingPathname(id));
    const res = await fetch(meta.url, { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as Meeting;
  } catch (err) {
    if (err instanceof BlobNotFoundError) return null;
    // Blob henüz CDN'de yayılmamış olabilir ya da geçici bir ağ hatası —
    // "bulunamadı" ile karıştırmamak için tekrar fırlat.
    throw err;
  }
}

export async function saveMeeting(meeting: Meeting): Promise<void> {
  meeting.updatedAt = new Date().toISOString();
  await writeMeeting(meeting);
}

export async function updateMeeting(
  id: string,
  patch: Partial<Meeting>,
): Promise<Meeting | null> {
  const meeting = await getMeeting(id);
  if (!meeting) return null;
  const updated = { ...meeting, ...patch };
  await saveMeeting(updated);
  return updated;
}

export async function listMeetings(): Promise<MeetingSummaryListItem[]> {
  const { blobs } = await list({ prefix: "meetings/", limit: 1000 });
  const items = await Promise.all(
    blobs.map(async (b) => {
      const res = await fetch(b.url, { cache: "no-store" });
      const m = (await res.json()) as Meeting;
      return {
        id: m.id,
        title: m.title,
        createdAt: m.createdAt,
        durationSec: m.durationSec,
        status: m.status,
        todoCount: m.todos.length,
        todoDoneCount: m.todos.filter((t) => t.done).length,
      } satisfies MeetingSummaryListItem;
    }),
  );
  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function deleteMeeting(id: string): Promise<void> {
  const meeting = await getMeeting(id);
  const targets = [meetingPathname(id)];
  if (meeting?.audioUrl) targets.push(meeting.audioUrl);
  await del(targets);
}

export async function saveAudioFile(
  meetingId: string,
  extension: string,
  data: Buffer,
  contentType: string,
): Promise<string> {
  const blob = await put(`audio/${meetingId}.${extension}`, data, {
    access: "public",
    contentType,
    allowOverwrite: true,
  });
  return blob.url;
}
