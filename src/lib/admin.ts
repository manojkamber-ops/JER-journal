// Who may use the admin portal: signed-in accounts whose email is listed in ADMIN_EMAILS (comma-separated, set in
// Vercel → Settings → Environment Variables). Without ADMIN_EMAILS nobody is an admin.
import { getCurrentUser } from "@/lib/auth";

export function adminEmails() {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export async function getAdmin() {
  const user = await getCurrentUser().catch(() => null);
  const admin = !!user && adminEmails().includes(user.email.toLowerCase());
  return { user, admin };
}
