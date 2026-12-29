// "Account created" and "new sign-in" emails sent from the reader's browser through EmailJS (free plan), using the
// public IDs in JOURNAL_INFO.emailjs. Nothing is sent while they are empty. The message text is the same as the
// server-side (Resend) emails in email.ts. The EmailJS template body is {{{html}}} (the designed email below).
import { JOURNAL_INFO } from "@/data/journal";
import { accountCreatedEmail, describeDevice, signInEmail } from "@/lib/email";

export const emailjsEnabled = () => Boolean(JOURNAL_INFO.emailjs.serviceId && JOURNAL_INFO.emailjs.templateId && JOURNAL_INFO.emailjs.publicKey);

export async function sendAccountEmail(kind: "created" | "signin", user: { name: string; email: string }) {
  if (!emailjsEnabled()) return false;
  const msg = kind === "created" ? accountCreatedEmail(user) : signInEmail(user, { at: new Date(), device: describeDevice(navigator.userAgent) });
  try {
    const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service_id: JOURNAL_INFO.emailjs.serviceId,
        template_id: JOURNAL_INFO.emailjs.templateId,
        user_id: JOURNAL_INFO.emailjs.publicKey,
        template_params: { to_email: msg.to, to_name: user.name, subject: msg.subject, message: msg.text, html: msg.html, reply_to: JOURNAL_INFO.contactEmail },
      }),
    });
    return res.ok;
  } catch {
    return false; // the email is a courtesy notice: never block sign-in
  }
}
