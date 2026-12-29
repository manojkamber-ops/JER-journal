// Who may use the admin portal: signed-in accounts whose email is listed in ADMIN_EMAILS (comma-separated, set in
// Vercel → Settings → Environment Variables). When ADMIN_EMAILS is not set, DEFAULT_ADMIN_EMAILS below is used.
// Accounts are not email-verified, so the listed email must be registered on the site by its owner.
import { getCurrentUser } from "@/lib/auth";

const DEFAULT_ADMIN_EMAILS = ["manojkamber@gmail.com"];

export function adminEmails() {
  const configured = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return configured.length ? configured : DEFAULT_ADMIN_EMAILS;
}

export async function getAdmin() {
  const user = await getCurrentUser().catch(() => null);
  const admin = !!user && adminEmails().includes(user.email.toLowerCase());
  return { user, admin };
}
