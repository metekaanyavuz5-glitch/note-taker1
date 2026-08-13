import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { BetaMessageParam } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import { z } from "zod";
import { randomUUID } from "crypto";
import type {
  ChatCitation,
  ChatTurn,
  MeetingNotes,
  Speaker,
  TodoItem,
  TranscriptSegment,
} from "./types";

const MODEL = "claude-opus-5";

let _client: Anthropic | null = null;
function client(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("ANTHROPIC_API_KEY tanımlı değil. .env.local dosyasına ekleyin.");
  }
  if (!_client) _client = new Anthropic();
  return _client;
}

function formatTimestamp(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function renderTranscript(segments: TranscriptSegment[], speakers: Speaker[]): string {
  const labelOf = new Map(speakers.map((s) => [s.id, s.label]));
  return segments
    .map((seg, i) => {
      const label = labelOf.get(seg.speaker) ?? seg.speaker;
      return `[${i}] ${label} (${formatTimestamp(seg.start)}): ${seg.text}`;
    })
    .join("\n");
}

const AnalysisSchema = z.object({
  summary: z
    .string()
    .describe("Toplantının 3-5 cümlelik, doğal Türkçe akıcı özeti. Madde işareti yok, düz metin."),
  sections: z
    .array(
      z.object({
        title: z.string().describe("Kısa başlık, örn. 'Fiyatlandırma', 'Ürün kararları'"),
        bullets: z.array(z.string()).describe("Bu başlık altındaki doğal Türkçe not maddeleri"),
      }),
    )
    .describe("Toplantının konu başlıklarına ayrılmış detaylı notları"),
  todos: z
    .array(
      z.object({
        text: z.string().describe("Görevin kendisi, emir kipiyle kısa ve net, doğal Türkçe"),
        owner: z.string().nullable().describe("Görevi üstlenen kişinin adı, belirtilmemişse null"),
        dueText: z
          .string()
          .nullable()
          .describe("Transkriptte geçen orijinal göreli zaman ifadesi, örn. 'haftaya salı'"),
        dueDate: z
          .string()
          .nullable()
          .describe("dueText'in referans tarihe göre çözülmüş hali, YYYY-MM-DD formatında; belirsizse null"),
        sourceSegmentIndex: z
          .number()
          .int()
          .nullable()
          .describe("Bu görevin geçtiği transkript segmentinin [idx] numarası"),
      }),
    )
    .describe(
      "Transkriptten çıkarılan görevler. Açık görevlerin yanı sıra 'ben bakarım', 'sana dönerim', " +
        "'kontrol edip söylerim' gibi üstü kapalı sorumluluk ifadelerini de görev olarak yakala.",
    ),
  speakerNames: z
    .array(
      z.object({
        speakerId: z.string().describe("Transkriptteki konuşmacı etiketi, örn. 'Konuşmacı 1'"),
        name: z.string().describe("Transkript içeriğinden çıkarılan gerçek ad"),
      }),
    )
    .describe(
      "Konuşmacılar birbirine isimle hitap ettiyse veya kendini tanıttıysa gerçek adları buraya " +
        "çıkar. Emin olmadığın konuşmacıyı listeye ekleme.",
    ),
});

const SYSTEM_PROMPT = `Sen Türkçe iş toplantılarını analiz eden bir asistansın. Görevin, ham bir konuşma
transkriptinden doğal, akıcı Türkçe notlar ve net görevler çıkarmak.

Kesin kurallar:
- Yazdığın her şey ana dili Türkçe olan biri tarafından yazılmış gibi okunmalı. "Toplantı katılımcıları
  tarafından değerlendirilmiştir" gibi çeviri kokan resmi kalıplar KULLANMA. Doğrudan, gündelik iş Türkçesi
  kullan: "Fiyatlandırmayı gözden geçirecekler", "Mert teklifi güncelleyecek" gibi.
- Transkriptte ASR kaynaklı yazım hataları olabilir (özel isimler, ürün adları, İngilizce jargon yanlış
  yazılmış olabilir) — bağlamdan makul olanı çıkar, açıkça saçma bir kelimeyi olduğu gibi tekrarlama.
- Türkçe'de sorumluluk çoğu zaman üstü kapalı ifade edilir: "ben bakarım", "sana dönerim", "not aldım",
  "halledeyim" gibi ifadeler gerçek görevlerdir — bunları kaçırma.
- Göreli tarih ifadelerini ("yarın", "haftaya salı", "ay sonuna kadar", "önümüzdeki hafta") sana verilen
  referans tarihe göre kesin bir tarihe çevir. Emin olamıyorsan dueDate'i null bırak ama dueText'i yaz.
- Notlar rapor gibi değil, toplantıya katılmış birinin tuttuğu düzgün not gibi olsun: kısa, isabetli, gereksiz
  tekrar yok.
- speakerNames'i yalnızca transkriptten gerçekten çıkarabildiğin isimlerle doldur; tahmin yürütme.`;

export async function analyzeMeeting(
  segments: TranscriptSegment[],
  speakers: Speaker[],
  referenceDateISO: string,
): Promise<{
  notes: MeetingNotes;
  todos: TodoItem[];
  speakerNames: { speakerId: string; name: string }[];
}> {
  const transcriptText = renderTranscript(segments, speakers);

  const response = await client().beta.messages.parse({
    model: MODEL,
    max_tokens: 8000,
    system: SYSTEM_PROMPT,
    output_format: betaZodOutputFormat(AnalysisSchema),
    messages: [
      {
        role: "user",
        content: `Referans tarih (bugün): ${referenceDateISO}\n\nTranskript:\n${transcriptText}`,
      },
    ],
  });

  const parsed = response.parsed_output;
  if (!parsed) {
    throw new Error("Claude yapılandırılmış analiz döndürmedi.");
  }

  const todos: TodoItem[] = parsed.todos.map((t) => ({
    id: randomUUID(),
    text: t.text,
    owner: t.owner,
    dueDate: t.dueDate,
    dueText: t.dueText,
    sourceSegmentIndex: t.sourceSegmentIndex,
    done: false,
  }));

  return {
    notes: { summary: parsed.summary, sections: parsed.sections },
    todos,
    speakerNames: parsed.speakerNames,
  };
}

const AnswerSchema = z.object({
  answer: z.string().describe("Soruya doğal Türkçe, net cevap. Bilmiyorsan açıkça söyle."),
  citations: z
    .array(
      z.object({
        segmentIndex: z.number().int().describe("Cevabı destekleyen transkript segmentinin [idx] numarası"),
        quote: z.string().describe("O segmentten kısa, birebir alıntı"),
      }),
    )
    .describe("Cevabı destekleyen transkript alıntıları; cevap transkriptte yoksa boş dizi"),
});

const QA_SYSTEM_PROMPT = `Sen bir toplantı transkripti ve notları üzerinde soru cevaplayan bir asistansın.
Yalnızca sana verilen transkript ve notlara dayanarak cevap ver; transkriptte olmayan bir şeyi uydurma.
Cevabı doğal, gündelik Türkçe ile ver — resmi çeviri diline kaçma. Mümkün olduğunca ilgili transkript
segmentlerini alıntıla (segmentIndex + quote). Sorunun cevabı transkriptte yoksa bunu açıkça söyle, citations
dizisini boş bırak.`;

export async function askAboutMeeting(
  question: string,
  segments: TranscriptSegment[],
  speakers: Speaker[],
  notes: MeetingNotes | null,
  history: ChatTurn[],
): Promise<{ answer: string; citations: ChatCitation[] }> {
  const transcriptText = renderTranscript(segments, speakers);
  const notesText = notes
    ? `Özet: ${notes.summary}\n\n${notes.sections
        .map((s) => `${s.title}:\n${s.bullets.map((b) => `- ${b}`).join("\n")}`)
        .join("\n\n")}`
    : "(henüz not çıkarılmadı)";

  const historyMessages: BetaMessageParam[] = history
    .slice(-8)
    .map((h) => ({ role: h.role, content: h.content }));

  const response = await client().beta.messages.parse({
    model: MODEL,
    max_tokens: 4000,
    system: QA_SYSTEM_PROMPT,
    output_format: betaZodOutputFormat(AnswerSchema),
    messages: [
      {
        role: "user",
        content: `TRANSKRİPT:\n${transcriptText}\n\nNOTLAR:\n${notesText}`,
      },
      { role: "assistant", content: "Transkripti ve notları inceledim, sorularını yanıtlamaya hazırım." },
      ...historyMessages,
      { role: "user", content: question },
    ],
  });

  const parsed = response.parsed_output;
  if (!parsed) {
    throw new Error("Claude yapılandırılmış cevap döndürmedi.");
  }

  return { answer: parsed.answer, citations: parsed.citations };
}
