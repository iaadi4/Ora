import { NextRequest, NextResponse } from "next/server";
import PDFDocument from "pdfkit";
import { HttpStatus } from "@/lib/http-status";
import { fail, getUser, serverError, unauthorized } from "@/lib/api-server";

/** Turns a transcript into a PDF. Optional `title` and `subtitle` head the page. */
export async function POST(req: NextRequest) {
  try {
    const user = await getUser(req);
    if (!user) return unauthorized();

    const body = await req.json().catch(() => null);
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    if (!text) {
      return fail("There's no transcript to export.", HttpStatus.BAD_REQUEST);
    }
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const subtitle =
      typeof body?.subtitle === "string" ? body.subtitle.trim() : "";

    const doc = new PDFDocument({ margin: 72 });
    const chunks: Uint8Array[] = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    const finished = new Promise<Buffer>((resolve) => {
      doc.on("end", () => resolve(Buffer.concat(chunks)));
    });

    if (title) {
      doc.font("Times-Bold").fontSize(18).text(title);
    }
    if (subtitle) {
      doc.font("Times-Italic").fontSize(11).fillColor("#555555").text(subtitle);
    }
    if (title || subtitle) {
      doc.moveDown();
    }
    doc
      .font("Times-Roman")
      .fontSize(12)
      .fillColor("#000000")
      .text(text, { align: "left", lineGap: 4 });
    doc.end();

    return new NextResponse(new Uint8Array(await finished), {
      status: HttpStatus.OK,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": "attachment; filename=journal.pdf",
      },
    });
  } catch (error) {
    return serverError(error);
  }
}
