import { NextRequest } from "next/server";
import { HttpStatus } from "@/lib/http-status";
import { fail, getUser, ok, serverError, unauthorized } from "@/lib/api-server";
import { prisma } from "@/lib/prisma";
import { uploadAudio } from "@/lib/s3";

const MAX_BYTES = 50 * 1024 * 1024;
const AUDIO_EXTENSION = /\.(mp3|wav|m4a|aac|ogg|oga|opus|flac|webm|mp4)$/i;

export async function POST(req: NextRequest) {
  try {
    const user = await getUser(req);
    if (!user) return unauthorized();

    const formData = await req.formData();
    const file = formData.get("file");
    const journalId = formData.get("journalId");
    const duration = Number(formData.get("duration"));

    if (!(file instanceof File) || typeof journalId !== "string") {
      return fail("Choose an audio file to add.", HttpStatus.BAD_REQUEST);
    }
    if (!file.type.startsWith("audio/") && !AUDIO_EXTENSION.test(file.name)) {
      return fail(
        "That file isn't audio. Use MP3, WAV, M4A or similar.",
        HttpStatus.BAD_REQUEST
      );
    }
    if (file.size === 0) {
      return fail("That recording is empty.", HttpStatus.BAD_REQUEST);
    }
    if (file.size > MAX_BYTES) {
      return fail(
        "That file is over 50 MB. Use a shorter or more compressed recording.",
        HttpStatus.PAYLOAD_TOO_LARGE
      );
    }

    const journal = await prisma.journal.findFirst({
      where: { id: journalId, userId: user.id },
      select: { id: true },
    });
    if (!journal) {
      return fail(
        "This journal doesn't exist or was deleted.",
        HttpStatus.NOT_FOUND
      );
    }

    const audioUrl = await uploadAudio({
      body: Buffer.from(await file.arrayBuffer()),
      filename: file.name,
      contentType: file.type || undefined,
    });
    if (!audioUrl) {
      return fail(
        "The recording couldn't be stored. Try again.",
        HttpStatus.BAD_GATEWAY
      );
    }

    const entry = await prisma.entry.create({
      data: {
        userId: user.id,
        journalId,
        audioUrl,
        duration: Number.isFinite(duration) && duration > 0 ? duration : null,
      },
    });
    return ok(entry, "Entry saved", HttpStatus.CREATED);
  } catch (error) {
    return serverError(error);
  }
}
