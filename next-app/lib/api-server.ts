import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { HttpStatus } from "@/lib/http-status";

/** The signed-in user for this request, or null. */
export async function getUser(req: Request) {
  const session = await auth.api.getSession({ headers: req.headers });
  return session?.user ?? null;
}

export function ok<T>(data: T, message = "OK", status: HttpStatus = HttpStatus.OK) {
  return NextResponse.json({ success: true, message, data }, { status });
}

/** `message` is shown to the person using the app, so write it for them. */
export function fail(message: string, status: HttpStatus) {
  return NextResponse.json(
    { success: false, message, error: { message } },
    { status }
  );
}

export function unauthorized() {
  return fail("Sign in to continue.", HttpStatus.UNAUTHORIZED);
}

export function serverError(error: unknown) {
  console.error(error);
  return fail(
    "Something went wrong on our side. Try again.",
    HttpStatus.INTERNAL_SERVER_ERROR
  );
}
