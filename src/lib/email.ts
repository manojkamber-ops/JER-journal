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

const SANS = "-apple-system,'Segoe UI',Helvetica,Arial,sans-serif";
const LINK = "#0b5394";
const BRAND = "#823130";

/** A button-style link for the email body. */
const button = (href: string, label: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 22px"><tr><td style="background:${LINK};border-radius:2px">` +
  `<a href="${href}" style="display:inline-block;padding:11px 22px;font-family:${SANS};font-size:15px;font-weight:600;color:#ffffff;text-decoration:none">${label}</a></td></tr></table>`;

/** A grey "details" panel of label / value rows (values already escaped). */
const details = (rows: [string, string][]) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 22px;background:#f3f4f6;border-left:3px solid ${BRAND}">` +
  rows.map(([k, v]) => `<tr><td style="padding:9px 16px 0;font-family:${SANS};font-size:12px;color:#6b7280;text-transform:uppercase;letter-spacing:.04em">${k}</td></tr>` +
    `<tr><td style="padding:2px 16px 9px;font-family:${SANS};font-size:15px;color:#111827">${v}</td></tr>`).join("") +
  `</table>`;

/**
 * Publisher-style transactional email (clean white page, journal masthead, grey legal footer).
 * Blocks are raw HTML (escaped by the caller); plain strings become paragraphs.
 */
function layout(title: string, blocks: string[], preheader = "", signoff?: string) {
  const p = (b: string) => (b.startsWith("<table") ? b : `<p style="margin:0 0 16px">${b}</p>`);
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:#eceff1">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eceff1"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff">
<tr><td style="height:4px;background:${BRAND};font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:22px 32px 18px;border-bottom:1px solid #e5e7eb">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
  <td width="64" style="width:64px;padding-right:14px;vertical-align:middle"><a href="${SITE}"><img src="${SITE}/email-logo.png" width="56" height="56" alt="JER" style="display:block;width:56px;height:56px;border:0;border-radius:6px"></a></td>
  <td style="vertical-align:middle;font-family:Georgia,'Times New Roman',serif;font-size:21px;line-height:1.2;color:${BRAND}"><a href="${SITE}" style="color:${BRAND};text-decoration:none">${esc(JOURNAL_INFO.title)}</a>
    <div style="font-family:${SANS};font-size:12px;color:#6b7280;margin-top:4px">${esc(JOURNAL_INFO.publisher)}</div></td>
  <td align="right" style="font-family:${SANS};font-size:11px;color:#6b7280;white-space:nowrap;vertical-align:middle">ISSN ${JOURNAL_INFO.issnPrint}<br>eISSN ${JOURNAL_INFO.issnOnline}</td>
  </tr></table></td></tr>
<tr><td style="padding:30px 32px 10px;font-family:${SANS};font-size:15px;line-height:1.6;color:#1f2937">
<h1 style="margin:0 0 20px;font-family:${SANS};font-size:24px;line-height:1.3;font-weight:600;color:#111827">${esc(title)}</h1>
${blocks.map(p).join("\n")}
</td></tr>
<tr><td style="padding:0 32px 28px;font-family:${SANS};font-size:15px;line-height:1.6;color:#1f2937">${signoff ?? `Kind regards,<br><b>Editorial Office</b><br>${esc(JOURNAL_INFO.title)}`}</td></tr>
<tr><td style="padding:22px 32px;background:#f9fafb;border-top:1px solid #e5e7eb;font-family:${SANS};font-size:12px;line-height:1.6;color:#6b7280">
This is an automated message from the ${esc(JOURNAL_INFO.title)}; replies go to the editorial office.<br>
<a href="${SITE}" style="color:${LINK};text-decoration:none">www.jer-journal.org</a> &nbsp;·&nbsp; <a href="mailto:${esc(JOURNAL_INFO.contactEmail)}" style="color:${LINK};text-decoration:none">${esc(JOURNAL_INFO.contactEmail)}</a><br>
© ${new Date().getFullYear()} ${esc(JOURNAL_INFO.title)}, ${esc(JOURNAL_INFO.publisher)}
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
      `Welcome to the <i>${esc(JOURNAL_INFO.title)}</i>. Your reader account has been created successfully.`,
      details([["Name", esc(user.name)], ["Email address", esc(user.email)]]),
      `With your account you can save articles to your library, set up content alerts and track your manuscript submissions.`,
      button(SITE, "Go to the journal"),
      `If you did not create this account, please contact us at <a href="mailto:${esc(JOURNAL_INFO.contactEmail)}" style="color:${LINK}">${esc(JOURNAL_INFO.contactEmail)}</a>.`,
    ], "Your reader account has been created."),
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
      `We noticed a new sign-in to your <i>${esc(JOURNAL_INFO.title)}</i> account.`,
      details([["Account", esc(user.email)], ["Date and time", esc(when(info.at))], ["Device", esc(info.device)]]),
      `If this was you, there is nothing more to do.`,
      `If you don't recognise this sign-in, please contact us at <a href="mailto:${esc(JOURNAL_INFO.contactEmail)}" style="color:${LINK}">${esc(JOURNAL_INFO.contactEmail)}</a> straight away.`,
      button(SITE, "Go to the journal"),
    ], "A new sign-in to your account was detected."),
  };
}

const longDate = (iso: string) =>
  iso ? new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }) : "";

export type LetterAuthor = { name: string; email: string; title?: string; department?: string; institution?: string; city?: string; country?: string };
export type LetterPaper = {
  id: string; title: string; type: string; authors: string[]; volume: number; issue: number; year: number;
  pages: string; doi: string; received: string; accepted: string; publishedOnline: string;
};

export type LetterKind = "combined" | "acceptance" | "publication";

/** Formal acceptance-and-publication letter to an author, sent when their paper is first published from the admin portal. */
export function acceptanceEmail(author: LetterAuthor, paper: LetterPaper, sentOn = new Date()) {
  return authorLetter("combined", author, paper, sentOn);
}

/**
 * Formal letters to an author:
 *  - "acceptance":  the manuscript has been accepted (no publication details);
 *  - "publication": the accepted article is now published online (link, DOI, citation);
 *  - "combined":    both at once (used by the admin portal).
 */
export function authorLetter(kind: LetterKind, author: LetterAuthor, paper: LetterPaper, sentOn = new Date()) {
  const url = `${SITE}/#/article/${paper.id}`;
  // DOIs are not yet registered with Crossref (HANDOFF.md), so link to the journal's own DOI page, which resolves them.
  const doiUrl = `${SITE}/#/doi/${paper.doi}`;
  const ref = `JER-${paper.id}`;
  const today = sentOn.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "long", year: "numeric" });
  const fullName = [author.title?.trim(), author.name.trim()].filter(Boolean).join(" ");
  const salutation = author.title?.trim() ? `${author.title.trim()} ${author.name.trim().split(/\s+/).pop()}` : author.name.trim();
  const address = [author.department, author.institution, [author.city, author.country].filter((x) => x?.trim()).join(", ")]
    .map((x) => x?.trim()).filter(Boolean) as string[];
  const issue = `Volume ${paper.volume}, Issue ${paper.issue} (${paper.year})${paper.pages ? `, pp. ${paper.pages}` : ""}`;
  const citation = `${paper.authors.join(", ")} (${paper.year}). ${paper.title}. ${JOURNAL_INFO.title}, ${paper.volume}(${paper.issue})${paper.pages ? `, ${paper.pages}` : ""}. doi: ${paper.doi}`;
  const accepted = kind === "acceptance";
  const history = [
    paper.received && `Received ${longDate(paper.received)}`,
    paper.accepted && `Accepted ${longDate(paper.accepted)}`,
    paper.publishedOnline && `Published online ${longDate(paper.publishedOnline)}`,
  ].filter(Boolean).join(" · ");
  const acceptedOn = paper.accepted ? ` on ${longDate(paper.accepted)}` : "";

  const T = {
    combined: {
      title: "Acceptance and publication of your article",
      subject: `Acceptance and publication of your article — ${JOURNAL_INFO.title} (Ref. ${ref})`,
      preheader: `Your article "${paper.title}" has been accepted and is now published online.`,
      opening: (t: string, j: string) =>
        `On behalf of the Editorial Board, we are pleased to inform you that your manuscript entitled ${t} has been <b>accepted for publication</b> in ${j} following peer review. The article has now been published online and is openly available on the journal&rsquo;s website.`,
    },
    acceptance: {
      title: "Acceptance of your manuscript",
      subject: `Acceptance of your manuscript — ${JOURNAL_INFO.title} (Ref. ${ref})`,
      preheader: `Your manuscript "${paper.title}" has been accepted for publication.`,
      opening: (t: string, j: string) =>
        `On behalf of the Editorial Board, we are pleased to inform you that your manuscript entitled ${t} has been <b>accepted for publication</b> in ${j}${acceptedOn} following peer review. Congratulations on this achievement.`,
    },
    publication: {
      title: "Your article is now published online",
      subject: `Your article is now published online — ${JOURNAL_INFO.title} (Ref. ${ref})`,
      preheader: `Your article "${paper.title}" is now published online.`,
      opening: (t: string, j: string) =>
        `We are pleased to inform you that your article entitled ${t}, accepted for publication in ${j}${acceptedOn}, has now been <b>published online</b>${paper.publishedOnline ? ` on ${longDate(paper.publishedOnline)}` : ""} and is openly available on the journal&rsquo;s website.`,
    },
  }[kind];
  const strip = (h: string) => h.replace(/<[^>]+>/g, "").replace(/&rsquo;/g, "'").replace(/&ldquo;|&rdquo;/g, '"');
  const openingHtml = T.opening(`<b>&ldquo;${esc(paper.title)}&rdquo;</b>`, `the <i>${esc(JOURNAL_INFO.title)}</i>`);
  const openingText = strip(T.opening(`"${paper.title}"`, `the ${JOURNAL_INFO.title}`));

  const rows: [string, string, string][] = [
    ["Manuscript reference", esc(ref), ref],
    ["Article title", `<b>${esc(paper.title)}</b>`, paper.title],
    ["Author(s)", esc(paper.authors.join(", ")), paper.authors.join(", ")],
    ["Article type", esc(paper.type), paper.type],
    accepted
      ? ["Journal", `<i>${esc(JOURNAL_INFO.title)}</i>`, JOURNAL_INFO.title]
      : ["Published in", `<i>${esc(JOURNAL_INFO.title)}</i>, ${esc(issue)}`, `${JOURNAL_INFO.title}, ${issue}`],
    ...(history ? [["Article history", esc(history), history] as [string, string, string]] : []),
    ...(accepted
      ? []
      : ([
          ["DOI", `<a href="${doiUrl}" style="color:${LINK};text-decoration:none">${esc(paper.doi)}</a>`, paper.doi],
          ["Licence", esc(JOURNAL_INFO.license), JOURNAL_INFO.license],
        ] as [string, string, string][])),
  ];
  const row = (k: string, v: string) =>
    `<tr><td style="padding:9px 14px;width:34%;vertical-align:top;border-bottom:1px solid #e5e7eb;font-family:${SANS};font-size:13px;color:#6b7280">${k}</td>` +
    `<td style="padding:9px 14px;vertical-align:top;border-bottom:1px solid #e5e7eb;font-family:${SANS};font-size:14px;color:#111827">${v}</td></tr>`;
  const table =
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 22px;border:1px solid #e5e7eb;border-top:3px solid ${BRAND}">` +
    rows.map(([k, v]) => row(k, v)).join("") +
    `</table>`;

  const letterhead =
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 22px"><tr>` +
    `<td style="vertical-align:top;font-family:${SANS};font-size:14px;line-height:1.5;color:#111827">${esc(fullName)}${address.map((l) => `<br><span style="color:#4b5563">${esc(l)}</span>`).join("")}</td>` +
    `<td align="right" style="vertical-align:top;font-family:${SANS};font-size:13px;line-height:1.5;color:#4b5563;white-space:nowrap">${esc(today)}<br>Ref.: ${esc(ref)}</td>` +
    `</tr></table>`;

  const signoff =
    `Yours sincerely,<br><br><b>Editorial Office</b><br><i>${esc(JOURNAL_INFO.title)}</i><br>` +
    `<span style="font-size:13px;color:#4b5563">${esc(JOURNAL_INFO.department)}<br>${esc(JOURNAL_INFO.editorInChiefOffice)}<br>` +
    `<a href="mailto:${esc(JOURNAL_INFO.contactEmail)}" style="color:${LINK};text-decoration:none">${esc(JOURNAL_INFO.contactEmail)}</a> · ${esc(JOURNAL_INFO.phone)}</span>`;

  const mail = `<a href="mailto:${esc(JOURNAL_INFO.contactEmail)}" style="color:${LINK}">${esc(JOURNAL_INFO.contactEmail)}</a>`;
  const after = accepted
    ? {
        html: [
          `${paper.publishedOnline ? "" : "The editorial office will contact you if anything further is needed before publication. "}Please quote the manuscript reference above in any correspondence with us at ${mail}.`,
          `Thank you for choosing the <i>${esc(JOURNAL_INFO.title)}</i> for your work.`,
        ],
        text: [
          `${paper.publishedOnline ? "" : "The editorial office will contact you if anything further is needed before publication. "}Please quote the manuscript reference above in any correspondence with us at ${JOURNAL_INFO.contactEmail}.`,
          `Thank you for choosing the ${JOURNAL_INFO.title} for your work.`,
        ],
      }
    : {
        html: [
          button(url, "View the published article"),
          `<span style="font-size:13px;color:#6b7280;text-transform:uppercase;letter-spacing:.04em">Suggested citation</span><br><span style="font-size:14px;color:#374151">${esc(citation)}</span>`,
          `We encourage you to share your article using its DOI link. If you notice any error in the published version, please write to ${mail}, quoting the manuscript reference above.`,
          `Thank you for choosing the <i>${esc(JOURNAL_INFO.title)}</i>. We look forward to receiving your future work.`,
        ],
        text: [
          `Read your article: ${url}`,
          `Suggested citation: ${citation}`,
          `We encourage you to share your article using its DOI link. If you notice any error in the published version, please write to ${JOURNAL_INFO.contactEmail}, quoting the manuscript reference above.`,
          `Thank you for choosing the ${JOURNAL_INFO.title}. We look forward to receiving your future work.`,
        ],
      };

  const text = [
    `${today}\nRef.: ${ref}`,
    [fullName, ...address].join("\n"),
    `Subject: ${T.title}`,
    `Dear ${salutation},`,
    openingText,
    rows.map(([k, , v]) => `${k}: ${v}`).join("\n"),
    ...after.text,
    `Yours sincerely,\n\nEditorial Office\n${JOURNAL_INFO.title}\n${JOURNAL_INFO.department}\n${JOURNAL_INFO.editorInChiefOffice}\n${JOURNAL_INFO.contactEmail}`,
  ];

  return {
    to: author.email,
    subject: T.subject,
    text: text.join("\n\n"),
    html: layout(T.title, [letterhead, `Dear ${esc(salutation)},`, openingHtml, table, ...after.html], T.preheader, signoff),
  };
}
