import { NextResponse } from "next/server";
import { adminEmails, getAdmin } from "@/lib/admin";
import { emailEnabled } from "@/lib/email";

// Whether the signed-in account may use the admin portal; admins also see whether account emails are configured.
export async function GET() {
  const { user, admin } = await getAdmin();
  return NextResponse.json({
    signedIn: !!user,
    email: user?.email ?? null,
    admin,
    configured: adminEmails().length > 0,
    ...(admin ? { emailConfigured: emailEnabled() } : {}),
  });
}
