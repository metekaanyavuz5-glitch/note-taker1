export interface Speaker {
  id: string; // ElevenLabs speaker_id, e.g. "speaker_0"
  label: string; // kullanıcı tarafından düzenlenebilir görünen ad
}

export interface TranscriptSegment {
  speaker: string; // Speaker.id
  start: number; // saniye
  end: number; // saniye
  text: string;
}

export interface TodoItem {
  id: string;
  text: string;
  owner: string | null;
  dueDate: string | null; // ISO 8601 tarih, göreli ifadeden çözülmüş
  dueText: string | null; // orijinal ifade, ör. "önümüzdeki salı"
  sourceSegmentIndex: number | null;
  done: boolean;
}

export interface NoteSection {
  title: string;
  bullets: string[];
}

export interface MeetingNotes {
  summary: string;
  sections: NoteSection[];
}

export interface ChatCitation {
  segmentIndex: number;
  quote: string;
}

export interface ChatTurn {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: ChatCitation[];
  createdAt: string;
}

export type MeetingStatus =
  | "recording"
  | "uploaded"
  | "transcribing"
  | "analyzing"
  | "ready"
  | "error";

export interface Meeting {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  durationSec: number | null;
  status: MeetingStatus;
  error: string | null;
  audioUrl: string | null; // Vercel Blob'daki public ses dosyası URL'i
  speakers: Speaker[];
  transcript: TranscriptSegment[] | null;
  notes: MeetingNotes | null;
  todos: TodoItem[];
  chat: ChatTurn[];
}

export interface MeetingSummaryListItem {
  id: string;
  title: string;
  createdAt: string;
  durationSec: number | null;
  status: MeetingStatus;
  todoCount: number;
  todoDoneCount: number;
}
