// Account emails ("account created", "new sign-in"), sent through Resend's HTTP API (https://resend.com).
// Needs two environment variables in Vercel; without them nothing is sent and sign-up / sign-in work as before:
//   RESEND_API_KEY  — API key from resend.com (secret; added by the site owner)
//   EMAIL_FROM      — sender on a domain verified in Resend, e.g. "Journal of Economic Research <no-reply@jer-journal.org>"
import { JOURNAL_INFO } from "@/data/journal";

const SITE = "https://www.jer-journal.org";

export const emailEnabled = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Sends one email; returns false (and logs) when email is not configured or the provider refuses it. */
export async function sendEmail(msg: { to: string; subject: string; text: string; html: string }) {
  if (!emailEnabled()) {
    console.info(`Email not configured (RESEND_API_KEY / EMAIL_FROM): skipped "${msg.subject}"`);
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [msg.to], reply_to: JOURNAL_INFO.contactEmail, subject: msg.subject, text: msg.text, html: msg.html }),
    });
    if (!res.ok) console.error("Email not sent:", res.status, await res.text());
    return res.ok;
  } catch (e) {
    console.error("Email not sent:", e);
    return false;
  }
}

/** Simple branded HTML around plain paragraphs (each already escaped or trusted). */
function layout(title: string, paragraphs: string[]) {
  return `<!DOCTYPE html><html><body style="margin:0;background:#f5f3ef;font-family:Georgia,'Times New Roman',serif;color:#1d1d1f">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e3ded6">
<tr><td style="background:#823130;color:#ffffff;padding:18px 24px;font-size:20px;font-weight:bold">${esc(JOURNAL_INFO.title)}</td></tr>
<tr><td style="padding:24px;font-size:15px;line-height:1.55">
<h1 style="font-size:19px;margin:0 0 14px;color:#0c2a4d">${esc(title)}</h1>
${paragraphs.map((p) => `<p style="margin:0 0 12px">${p}</p>`).join("\n")}
</td></tr>
<tr><td style="padding:14px 24px;border-top:1px solid #eee;font-family:Helvetica,Arial,sans-serif;font-size:12px;color:#777">
${esc(JOURNAL_INFO.title)} · <a href="${SITE}" style="color:#823130">www.jer-journal.org</a> · ${esc(JOURNAL_INFO.contactEmail)}
</td></tr></table></td></tr></table></body></html>`;
}

const when = (d: Date) =>
  d.toLocaleString("en-GB", { timeZone: "Asia/Kolkata", dateStyle: "long", timeStyle: "short" }) + " (IST)";

/** Readable browser / system from a User-Agent header, e.g. "Chrome on macOS". */
export function describeDevice(ua: string | null) {
  if (!ua) return "an unknown device";
  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\/|Opera/.test(ua) ? "Opera" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "a browser";
  const os = /iPhone|iPad/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Mac OS X/.test(ua) ? "macOS" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "an unknown system";
  return `${browser} on ${os}`;
}

export function accountCreatedEmail(user: { name: string; email: string }) {
  const title = "Your account has been created";
  const lines = [
    `Dear ${user.name},`,
    `Welcome to the ${JOURNAL_INFO.title}. Your reader account has been created with this email address (${user.email}).`,
    `With your account you can save articles to your library, follow content alerts and track your manuscript submissions: ${SITE}`,
    `If you did not create this account, please contact us at ${JOURNAL_INFO.contactEmail}.`,
    `Editorial Office, ${JOURNAL_INFO.title}`,
  ];
  return {
    to: user.email,
    subject: `Welcome to the ${JOURNAL_INFO.title}: your account has been created`,
    text: lines.join("\n\n"),
    html: layout(title, [
      `Dear ${esc(user.name)},`,
      `Welcome to the <i>${esc(JOURNAL_INFO.title)}</i>. Your reader account has been created with this email address (<b>${esc(user.email)}</b>).`,
      `With your account you can save articles to your library, follow content alerts and track your manuscript submissions.`,
      `<a href="${SITE}" style="display:inline-block;background:#823130;color:#ffffff;text-decoration:none;padding:9px 16px;font-family:Helvetica,Arial,sans-serif;font-size:14px">Go to the journal</a>`,
      `If you did not create this account, please contact us at <a href="mailto:${esc(JOURNAL_INFO.contactEmail)}">${esc(JOURNAL_INFO.contactEmail)}</a>.`,
      `Editorial Office<br>${esc(JOURNAL_INFO.title)}`,
    ]),
  };
}

export function signInEmail(user: { name: string; email: string }, info: { at: Date; device: string }) {
  const title = "New sign-in to your account";
  const lines = [
    `Dear ${user.name},`,
    `Your ${JOURNAL_INFO.title} account (${user.email}) was signed in on ${when(info.at)} from ${info.device}.`,
    `If this was you, there is nothing to do.`,
    `If you don't recognise this sign-in, please contact us at ${JOURNAL_INFO.contactEmail} straight away.`,
    `Editorial Office, ${JOURNAL_INFO.title}`,
  ];
  return {
    to: user.email,
    subject: `New sign-in to your ${JOURNAL_INFO.title} account`,
    text: lines.join("\n\n"),
    html: layout(title, [
      `Dear ${esc(user.name)},`,
      `Your <i>${esc(JOURNAL_INFO.title)}</i> account (<b>${esc(user.email)}</b>) was signed in on <b>${esc(when(info.at))}</b> from <b>${esc(info.device)}</b>.`,
      `If this was you, there is nothing to do.`,
      `If you don't recognise this sign-in, please contact us at <a href="mailto:${esc(JOURNAL_INFO.contactEmail)}">${esc(JOURNAL_INFO.contactEmail)}</a> straight away.`,
      `Editorial Office<br>${esc(JOURNAL_INFO.title)}`,
    ]),
  };
}
