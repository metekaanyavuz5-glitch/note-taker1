import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getMeeting, saveMeeting } from "@/lib/store";
import { askAboutMeeting } from "@/lib/anthropic";
import { checkRateLimit, getClientIp } from "@/lib/ratelimit";
import { storageErrorResponse } from "@/lib/apiError";
import type { ChatTurn } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const rate = await checkRateLimit("ask", getClientIp(req));
  if (rate.limited) {
    return NextResponse.json(
      { error: "Çok fazla soru soruldu. Lütfen bir süre sonra tekrar dene." },
      { status: 429 },
    );
  }

  const { id } = await params;
  let meeting;
  try {
    meeting = await getMeeting(id);
  } catch (err) {
    return storageErrorResponse(err);
  }
  if (!meeting) {
    return NextResponse.json({ error: "Toplantı bulunamadı." }, { status: 404 });
  }
  if (!meeting.transcript || meeting.transcript.length === 0) {
    return NextResponse.json(
      { error: "Bu toplantı için henüz transkript yok." },
      { status: 400 },
    );
  }

  const body = await req.json().catch(() => ({}));
  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (!question) {
    return NextResponse.json({ error: "Soru boş olamaz." }, { status: 400 });
  }

  const userTurn: ChatTurn = {
    id: randomUUID(),
    role: "user",
    content: question,
    createdAt: new Date().toISOString(),
  };

  try {
    const { answer, citations } = await askAboutMeeting(
      question,
      meeting.transcript,
      meeting.speakers,
      meeting.notes,
      meeting.chat,
    );

    const assistantTurn: ChatTurn = {
      id: randomUUID(),
      role: "assistant",
      content: answer,
      citations,
      createdAt: new Date().toISOString(),
    };

    meeting.chat = [...meeting.chat, userTurn, assistantTurn];
    await saveMeeting(meeting);

    return NextResponse.json({ chat: meeting.chat });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Soru yanıtlanamadı." },
      { status: 500 },
    );
  }
}
