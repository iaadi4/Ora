import { NextRequest } from "next/server";
import { HttpStatus } from "@/lib/http-status";
import { fail, getUser, ok, serverError, unauthorized } from "@/lib/api-server";
import { prisma } from "@/lib/prisma";
import { getAudio } from "@/lib/s3";

const mlServerUrl = process.env.ML_SERVER_URL || "http://localhost:8000";

interface TranscriptionResult {
  text: string;
  language?: string;
  top_emotion?: { label: string; score: number };
}

/** Transcribes one of the signed-in user's recordings and saves the result. */
export async function POST(req: NextRequest) {
  try {
    const user = await getUser(req);
    if (!user) return unauthorized();

    const body = await req.json().catch(() => null);
    if (typeof body?.entryId !== "string") {
      return fail("Choose a recording to transcribe.", HttpStatus.BAD_REQUEST);
    }

    const entry = await prisma.entry.findFirst({
      where: { id: body.entryId, userId: user.id },
    });
    if (!entry) {
      return fail(
        "That recording doesn't exist any more.",
        HttpStatus.NOT_FOUND
      );
    }

    const audio = await getAudio(entry.audioUrl);
    const form = new FormData();
    form.append(
      "file",
      new Blob([audio.bytes as BlobPart], {
        type: audio.contentType?.startsWith("audio/")
          ? audio.contentType
          : "audio/mpeg",
      }),
      "audio"
    );

    let response: Response;
    try {
      response = await fetch(`${mlServerUrl}/transcribe`, {
        method: "POST",
        body: form,
      });
    } catch {
      return fail(
        "The transcription service isn't reachable. Check that it's running, then try again.",
        HttpStatus.SERVICE_UNAVAILABLE
      );
    }
    if (!response.ok) {
      console.error("Transcription service error:", await response.text());
      return fail(
        "The recording couldn't be transcribed. Try again.",
        HttpStatus.BAD_GATEWAY
      );
    }

    const result = (await response.json()) as TranscriptionResult;
    const updated = await prisma.entry.update({
      where: { id: entry.id },
      data: {
        transcript: result.text.trim(),
        ...(result.top_emotion ? { sentiment: result.top_emotion } : {}),
        ...(result.language ? { language: result.language } : {}),
      },
    });
    return ok(updated, "Transcribed");
  } catch (error) {
    return serverError(error);
  }
}
