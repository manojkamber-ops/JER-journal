import { NextResponse } from "next/server";
import { adminEmails, getAdmin } from "@/lib/admin";

// Whether the signed-in account may use the admin portal.
export async function GET() {
  const { user, admin } = await getAdmin();
  return NextResponse.json({ signedIn: !!user, email: user?.email ?? null, admin, configured: adminEmails().length > 0 });
}
