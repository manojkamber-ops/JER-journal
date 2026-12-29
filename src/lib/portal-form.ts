// The admin portal's paper form and its conversion to the site's PaperSpec. Shared by the portal page (browser) and
// the admin API (server); no database access here.
import type { BodySection, BodySubsection } from "@/data/article-bodies";
import type { PaperSpec } from "@/data/paper-spec";
import { JOURNAL_INFO } from "@/data/journal";

export type PortalAuthor = {
  name: string;
  title: string; // e.g. "Dr."
  role: string; // e.g. "Research scholar"
  email: string;
  department: string;
  institution: string;
  city: string;
  country: string;
  corresponding: boolean;
};

export type PortalForm = {
  volume: number;
  issue: number;
  number: number; // article number within the issue (the NN in the id)
  title: string;
  type: "Research Article" | "Review Article" | "Short Communication";
  doi: string; // optional; blank = 10.17256/JER.<year>.<vol>.<issue>.<NNN>
  authors: PortalAuthor[];
  abstract: string;
  keywords: string; // comma-separated
  jelCodes: string; // comma-separated
  pages: string; // e.g. "1–24"
  received: string; // YYYY-MM-DD or ""
  accepted: string;
  published: string; // issue publication date
  publishedOnline: string;
  references: string; // one per line
  fullText: string; // plain text; blank = abstract-only paper (shown locked)
  acknowledgments: string;
  funding: string;
  dataAvailability: string;
};

/** Volume 1 appeared in 1996. */
export const volumeYear = (volume: number) => 1995 + volume;

export const articleId = (f: Pick<PortalForm, "volume" | "issue" | "number">) =>
  `${volumeYear(f.volume)}-v${f.volume}-i${f.issue}-${String(f.number).padStart(2, "0")}`;

export const defaultDoi = (f: Pick<PortalForm, "volume" | "issue" | "number">) =>
  `${JOURNAL_INFO.doiPrefix}/JER.${volumeYear(f.volume)}.${f.volume}.${f.issue}.${String(f.number).padStart(3, "0")}`;

export const emptyAuthor = (): PortalAuthor => ({
  name: "",
  title: "",
  role: "",
  email: "",
  department: "",
  institution: "",
  city: "",
  country: "India",
  corresponding: false,
});

export function emptyForm(volume: number, issue: number, number: number, published: string): PortalForm {
  return {
    volume,
    issue,
    number,
    title: "",
    type: "Research Article",
    doi: "",
    authors: [{ ...emptyAuthor(), corresponding: true }],
    abstract: "",
    keywords: "",
    jelCodes: "",
    pages: "",
    received: "",
    accepted: "",
    published,
    publishedOnline: new Date().toISOString().slice(0, 10),
    references: "",
    fullText: "",
    acknowledgments: "",
    funding: "",
    dataAvailability: "",
  };
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const list = (s: string) =>
  s
    .split(/[,;]/)
    .map((x) => x.trim())
    .filter(Boolean);

/** Problems that stop a paper from being saved (empty list = fine). */
export function validateForm(f: PortalForm): string[] {
  const errors: string[] = [];
  if (!Number.isInteger(f.volume) || f.volume < 1 || f.volume > 99) errors.push("Volume must be a number from 1 to 99.");
  if (!Number.isInteger(f.issue) || f.issue < 1 || f.issue > 9) errors.push("Issue must be a number from 1 to 9.");
  if (!Number.isInteger(f.number) || f.number < 1 || f.number > 99) errors.push("Article number must be from 1 to 99.");
  if (!f.title.trim()) errors.push("Title is required.");
  if (!f.abstract.trim()) errors.push("Abstract is required.");
  if (!f.authors.length || f.authors.some((a) => !a.name.trim() || !a.institution.trim()))
    errors.push("Every author needs a name and an institution.");
  if (f.authors.some((a) => a.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a.email.trim())))
    errors.push("An author email address is not valid.");
  if (f.doi.trim() && !/^10\.\d{4,9}\/\S+$/.test(f.doi.trim())) errors.push('DOI must look like "10.xxxx/…" (without https://doi.org/).');
  if (!DATE.test(f.published)) errors.push("Issue publication date is required.");
  for (const [label, v] of [
    ["Received", f.received],
    ["Accepted", f.accepted],
    ["Published online", f.publishedOnline],
  ] as const)
    if (v && !DATE.test(v)) errors.push(`${label} date must be YYYY-MM-DD.`);
  if (f.pages.trim() && !/^\d+\s*[–-]\s*\d+$/.test(f.pages.trim())) errors.push('Pages must look like "45–72".');
  return errors;
}

const slug = (t: string) =>
  t
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "section";

/**
 * Full text typed or pasted as plain text → sections. Paragraphs are separated by a blank line. A short one-line
 * paragraph that starts with a section number is a heading ("1. Introduction", "I. Introduction"); "2.1 Data" and
 * "A. Data" are subsections. A heading without a number is treated as an ordinary paragraph.
 */
export function textToBody(text: string): BodySection[] | undefined {
  const blocks = text
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((b) => b.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);
  if (!blocks.length) return undefined;
  const top = /^(\d+|[IVXLC]+)\.?\s+\S.{0,150}$/;
  const sub = /^(\d+\.\d+(\.\d+)*|[A-H])\.?\s+\S.{0,150}$/;
  const sections: BodySection[] = [];
  let cur: BodySection | null = null;
  let subsection: BodySubsection | null = null;
  for (const b of blocks) {
    const isShort = b.length <= 160 && !/[.:;]$/.test(b.replace(/^[\dIVXLC.]+\s*/, ""));
    if (isShort && sub.test(b)) {
      if (!cur) {
        cur = { id: "section", heading: "", paragraphs: [] };
        sections.push(cur);
      }
      subsection = { id: slug(b.replace(/^[\dA-H.]+\s*/, "")), heading: b, paragraphs: [] };
      (cur.subsections ??= []).push(subsection);
      continue;
    }
    if (isShort && top.test(b)) {
      cur = { id: slug(b.replace(/^[\dIVXLC.]+\s*/, "")), heading: b, paragraphs: [] };
      sections.push(cur);
      subsection = null;
      continue;
    }
    if (!cur) {
      cur = { id: "text", heading: "", paragraphs: [] };
      sections.push(cur);
    }
    (subsection ?? cur).paragraphs.push(b);
  }
  // Unique ids
  const seen = new Map<string, number>();
  for (const s of sections)
    for (const x of [s, ...(s.subsections ?? [])]) {
      const n = (seen.get(x.id) ?? 0) + 1;
      seen.set(x.id, n);
      if (n > 1) x.id = `${x.id}-${n}`;
    }
  return sections;
}

/** References typed one per line; leading "[1]" or "1." numbering is removed (the site numbers them). */
export const parseReferences = (text: string) =>
  text
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(\[\d+\]|\d+[.)])\s*/, "").trim())
    .filter(Boolean);

/** Portal form → the site's paper format. `pdf` is the uploaded PDF's size and URL, if any. */
export function formToSpec(f: PortalForm, pdf?: { url: string; size: number }): PaperSpec {
  const clean = (s: string) => s.trim() || undefined;
  const body = textToBody(f.fullText);
  return {
    id: articleId(f),
    title: f.title.trim(),
    authors: f.authors.map((a) => ({
      name: a.name.trim(),
      corresponding: a.corresponding || undefined,
      title: clean(a.title),
      role: clean(a.role),
      email: clean(a.email),
      affiliation: { department: a.department.trim(), institution: a.institution.trim(), city: a.city.trim(), country: a.country.trim() },
    })),
    abstract: f.abstract.trim(),
    keywords: list(f.keywords),
    jelCodes: list(f.jelCodes),
    pages: f.pages.trim().replace(/\s*-\s*/, "–") || "1–20",
    volume: f.volume,
    issue: f.issue,
    year: volumeYear(f.volume),
    received: f.received,
    accepted: f.accepted,
    published: f.published,
    publishedOnline: f.publishedOnline || undefined,
    citations: 0,
    downloads: 0,
    pdfSize: pdf ? `${(pdf.size / 1048576).toFixed(2)} MB` : "0.30 MB",
    pdfUrl: pdf?.url,
    type: f.type,
    sample: false,
    doi: clean(f.doi),
    acknowledgments: clean(f.acknowledgments),
    funding: clean(f.funding),
    dataAvailability: clean(f.dataAvailability),
    refs: parseReferences(f.references),
    body,
  } as PaperSpec;
}
