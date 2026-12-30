// Emails sent from the browser through EmailJS (free plan, Brevo service, sender no-reply@jer-journal.org), using the
// public IDs in JOURNAL_INFO.emailjs. Nothing is sent while they are empty. The EmailJS template body is {{{html}}}
// (the designed email from email.ts); subject, recipient and reply-to are template variables too.
import { JOURNAL_INFO } from "@/data/journal";
import { accountCreatedEmail, authorLetter, describeDevice, signInEmail, type LetterAuthor, type LetterKind, type LetterPaper } from "@/lib/email";

export const emailjsEnabled = () => Boolean(JOURNAL_INFO.emailjs.serviceId && JOURNAL_INFO.emailjs.templateId && JOURNAL_INFO.emailjs.publicKey);

async function send(msg: { to: string; subject: string; text: string; html: string }, toName: string) {
  if (!emailjsEnabled()) return false;
  try {
    const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service_id: JOURNAL_INFO.emailjs.serviceId,
        template_id: JOURNAL_INFO.emailjs.templateId,
        user_id: JOURNAL_INFO.emailjs.publicKey,
        template_params: { to_email: msg.to, to_name: toName, subject: msg.subject, message: msg.text, html: msg.html, reply_to: JOURNAL_INFO.contactEmail },
      }),
    });
    return res.ok;
  } catch {
    return false; // emails are courtesy notices: never block the action that triggered them
  }
}

export async function sendAccountEmail(kind: "created" | "signin", user: { name: string; email: string }) {
  const msg = kind === "created" ? accountCreatedEmail(user) : signInEmail(user, { at: new Date(), device: describeDevice(navigator.userAgent) });
  return send(msg, user.name);
}

/** Sends a letter (combined acceptance + publication, acceptance only, or publication notice) to each author with an
 *  email address; returns who got it and who didn't. */
export async function sendAuthorLetters(
  kind: LetterKind,
  authors: LetterAuthor[],
  paper: LetterPaper,
) {
  const sent: string[] = [];
  const failed: string[] = [];
  const seen = new Set<string>();
  for (const a of authors) {
    const email = a.email.trim();
    if (!email || seen.has(email.toLowerCase())) continue;
    seen.add(email.toLowerCase());
    (await send(authorLetter(kind, { ...a, email }, paper), a.name) ? sent : failed).push(email);
  }
  return { sent, failed };
}
