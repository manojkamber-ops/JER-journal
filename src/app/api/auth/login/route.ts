import { NextResponse, after } from "next/server";
import { db } from "@/lib/db";
import { createSession, jsonError, publicUser, verifyPassword } from "@/lib/auth";
import { describeDevice, sendEmail, signInEmail } from "@/lib/email";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");

  const user = await db.user.findUnique({ where: { email } });
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return jsonError("Incorrect email or password.", 401);
  }
  await createSession(user.id);
  // Sign-in notice, sent after the response so sign-in is not slowed down (skipped when email is not configured)
  const device = describeDevice(req.headers.get("user-agent"));
  after(() => sendEmail(signInEmail(user, { at: new Date(), device })));
  return NextResponse.json({ user: publicUser(user) });
}
