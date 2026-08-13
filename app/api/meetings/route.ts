import { NextRequest, NextResponse } from "next/server";
import { createMeeting, listMeetings } from "@/lib/store";
import { checkRateLimit, getClientIp } from "@/lib/ratelimit";
import { storageErrorResponse } from "@/lib/apiError";

export async function GET() {
  try {
    const meetings = await listMeetings();
    return NextResponse.json({ meetings });
  } catch (err) {
    return storageErrorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  const rate = await checkRateLimit("create", getClientIp(req));
  if (rate.limited) {
    return NextResponse.json(
      { error: "Çok fazla toplantı oluşturuldu. Lütfen bir süre sonra tekrar dene." },
      { status: 429 },
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const title = typeof body.title === "string" ? body.title : "";
    const meeting = await createMeeting(title);
    return NextResponse.json({ meeting }, { status: 201 });
  } catch (err) {
    return storageErrorResponse(err);
  }
}
