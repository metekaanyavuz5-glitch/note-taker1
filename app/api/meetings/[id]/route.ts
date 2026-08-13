import { NextRequest, NextResponse } from "next/server";
import { deleteMeeting, getMeeting, saveMeeting } from "@/lib/store";
import { storageErrorResponse } from "@/lib/apiError";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    const meeting = await getMeeting(id);
    if (!meeting) {
      return NextResponse.json({ error: "Toplantı bulunamadı." }, { status: 404 });
    }
    return NextResponse.json({ meeting });
  } catch (err) {
    return storageErrorResponse(err);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    const meeting = await getMeeting(id);
    if (!meeting) {
      return NextResponse.json({ error: "Toplantı bulunamadı." }, { status: 404 });
    }

    const body = await req.json().catch(() => ({}));

    if (typeof body.title === "string") meeting.title = body.title;

    if (Array.isArray(body.speakers)) {
      meeting.speakers = body.speakers;
    }

    if (Array.isArray(body.todos)) {
      meeting.todos = body.todos;
    }

    if (body.todoUpdate && typeof body.todoUpdate.id === "string") {
      meeting.todos = meeting.todos.map((t) =>
        t.id === body.todoUpdate.id ? { ...t, ...body.todoUpdate.patch } : t,
      );
    }

    await saveMeeting(meeting);
    return NextResponse.json({ meeting });
  } catch (err) {
    return storageErrorResponse(err);
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    await deleteMeeting(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return storageErrorResponse(err);
  }
}
