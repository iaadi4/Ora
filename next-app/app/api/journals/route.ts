import { NextRequest } from "next/server";
import { HttpStatus } from "@/lib/http-status";
import { fail, getUser, ok, serverError, unauthorized } from "@/lib/api-server";
import { prisma } from "@/lib/prisma";

const MAX_TITLE_LENGTH = 80;

export async function POST(req: NextRequest) {
  try {
    const user = await getUser(req);
    if (!user) return unauthorized();

    const body = await req.json().catch(() => null);
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    if (!title) {
      return fail("Give the journal a title.", HttpStatus.BAD_REQUEST);
    }
    if (title.length > MAX_TITLE_LENGTH) {
      return fail(
        `Keep the title under ${MAX_TITLE_LENGTH} characters.`,
        HttpStatus.BAD_REQUEST
      );
    }

    const journal = await prisma.journal.create({
      data: { title, userId: user.id },
    });
    return ok(journal, "Journal created", HttpStatus.CREATED);
  } catch (error) {
    return serverError(error);
  }
}

/**
 * Lists the signed-in user's journals, most recently active first.
 * `?top=true` returns only the three with the most recordings.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await getUser(req);
    if (!user) return unauthorized();

    const journals = await prisma.journal.findMany({
      where: { userId: user.id },
      include: {
        entries: {
          select: { sentiment: true, duration: true, createdAt: true },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    let summaries = journals.map(({ entries, ...journal }) => ({
      ...journal,
      entryCount: entries.length,
      lastEntryAt: entries.at(-1)?.createdAt ?? null,
      moods: entries.map((entry) => ({
        label:
          (entry.sentiment as { label?: string } | null)?.label ?? null,
        duration: entry.duration,
      })),
    }));

    const lastActive = (j: (typeof summaries)[number]) =>
      Math.max(j.updatedAt.getTime(), j.lastEntryAt?.getTime() ?? 0);
    summaries.sort((a, b) => lastActive(b) - lastActive(a));

    if (new URL(req.url).searchParams.get("top") === "true") {
      summaries = [...summaries]
        .sort((a, b) => b.entryCount - a.entryCount)
        .slice(0, 3);
    }

    return ok(summaries, "Journals fetched");
  } catch (error) {
    return serverError(error);
  }
}
