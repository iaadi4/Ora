import { NextRequest } from "next/server";
import { HttpStatus } from "@/lib/http-status";
import { fail, getUser, ok, serverError, unauthorized } from "@/lib/api-server";
import { prisma } from "@/lib/prisma";
import { deleteAudio } from "@/lib/s3";

type Context = { params: Promise<{ id: string }> };

const MAX_TITLE_LENGTH = 80;
const MAX_NOTE_LENGTH = 5000;

const withEntries = {
  entries: { orderBy: { createdAt: "desc" as const } },
};

const notFound = () =>
  fail("This journal doesn't exist or was deleted.", HttpStatus.NOT_FOUND);

export async function GET(req: NextRequest, { params }: Context) {
  try {
    const { id } = await params;
    const user = await getUser(req);
    if (!user) return unauthorized();

    const journal = await prisma.journal.findFirst({
      where: { id, userId: user.id },
      include: withEntries,
    });
    if (!journal) return notFound();

    return ok(journal, "Journal fetched");
  } catch (error) {
    return serverError(error);
  }
}

export async function PUT(req: NextRequest, { params }: Context) {
  try {
    const { id } = await params;
    const user = await getUser(req);
    if (!user) return unauthorized();

    const body = await req.json().catch(() => null);
    const data: { title?: string; content?: string | null } = {};

    if (body?.title !== undefined) {
      const title = typeof body.title === "string" ? body.title.trim() : "";
      if (!title) {
        return fail("Give the journal a title.", HttpStatus.BAD_REQUEST);
      }
      if (title.length > MAX_TITLE_LENGTH) {
        return fail(
          `Keep the title under ${MAX_TITLE_LENGTH} characters.`,
          HttpStatus.BAD_REQUEST
        );
      }
      data.title = title;
    }

    if (body?.content !== undefined) {
      const content =
        typeof body.content === "string" ? body.content.trim() : "";
      if (content.length > MAX_NOTE_LENGTH) {
        return fail(
          `Keep the note under ${MAX_NOTE_LENGTH} characters.`,
          HttpStatus.BAD_REQUEST
        );
      }
      data.content = content || null;
    }

    const existing = await prisma.journal.findFirst({
      where: { id, userId: user.id },
      select: { id: true },
    });
    if (!existing) return notFound();

    const journal = await prisma.journal.update({
      where: { id },
      data,
      include: withEntries,
    });
    return ok(journal, "Journal updated");
  } catch (error) {
    return serverError(error);
  }
}

export async function DELETE(req: NextRequest, { params }: Context) {
  try {
    const { id } = await params;
    const user = await getUser(req);
    if (!user) return unauthorized();

    const journal = await prisma.journal.findFirst({
      where: { id, userId: user.id },
      include: { entries: { select: { audioUrl: true } } },
    });
    if (!journal) return notFound();

    // Recordings have to go first: the database won't remove a journal
    // that still has entries pointing at it.
    await prisma.$transaction([
      prisma.entry.deleteMany({ where: { journalId: id } }),
      prisma.journal.delete({ where: { id } }),
    ]);
    await deleteAudio(journal.entries.map((entry) => entry.audioUrl));

    return ok({ id }, "Journal deleted");
  } catch (error) {
    return serverError(error);
  }
}
