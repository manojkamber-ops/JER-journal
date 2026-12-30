"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { ExternalLink, FilePlus2, FileText, Loader2, Lock, Mail, Pencil, Plus, Send, Trash2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ARTICLES, CURRENT_ISSUE } from "@/data/journal";
import { api, useSession } from "../session";
import { useNav } from "../nav-context";
import {
  articleId,
  defaultDoi,
  emptyAuthor,
  emptyForm,
  validateForm,
  volumeYear,
  type PortalAuthor,
  type PortalForm,
} from "@/lib/portal-form";
import { emailjsEnabled, sendAuthorLetters } from "@/lib/emailjs";
import { authorLetter, type LetterPaper } from "@/lib/email";

// Admin portal (#/admin): editors add, edit, publish and remove papers. Papers are stored in the site's database and
// appear on the website (in their volume and issue) as soon as they are published.

type Me = { signedIn: boolean; email: string | null; admin: boolean; configured: boolean };
type Row = { id: string; status: string; form: PortalForm; pdfName: string | null; pdfSize: number | null; updatedAt: string };
type Editing = { form: PortalForm; previousId?: string; status: string; pdfName?: string | null };

/** The paper details used in the acceptance letter. */
const letterPaper = (form: PortalForm, id: string): LetterPaper => ({
  id,
  title: form.title,
  type: form.type,
  authors: form.authors.map((a) => a.name).filter(Boolean),
  volume: form.volume,
  issue: form.issue,
  year: volumeYear(form.volume),
  pages: form.pages,
  doi: form.doi.trim() || defaultDoi(form),
  received: form.received,
  accepted: form.accepted,
  publishedOnline: form.publishedOnline,
});

/** Authors who will receive the letter (those with an email address, once each). */
const letterRecipients = (form: PortalForm) => {
  const seen = new Set<string>();
  return form.authors.filter((a) => {
    const e = a.email.trim().toLowerCase();
    if (!e || seen.has(e)) return false;
    seen.add(e);
    return true;
  });
};

/** Letters the portal sends: the combined acceptance-and-publication letter, or a publication notice on its own. */
type MailKind = "combined" | "publication";
const MAIL_NAME: Record<MailKind, string> = { combined: "Acceptance & publication mail", publication: "Publication notice" };
type Preview = { id: string; form: PortalForm; who: number; sendable: boolean; kind: MailKind };

const TYPES: PortalForm["type"][] = ["Research Article", "Review Article", "Short Communication"];

function Field({ label, hint, children, className = "" }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <Label className="font-sans text-xs font-semibold text-gray-700">{label}</Label>
      <div className="mt-1">{children}</div>
      {hint && <p className="mt-1 font-sans text-[11px] text-gray-500">{hint}</p>}
    </div>
  );
}

export function AdminPage() {
  const { user, ready, openAuth } = useSession();
  const { navigate } = useNav();
  const [me, setMe] = useState<Me | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [otherIds, setOtherIds] = useState<string[]>([]);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<ReactNode>("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState<Record<string, string[]>>({}); // key: `${id}:${kind}`

  const openPreview = (id: string, form: PortalForm, sendable = true, kind: MailKind = "combined") => setPreview({ id, form, who: 0, sendable, kind });

  async function sendLetter() {
    if (!preview) return;
    setSending(true);
    const name = MAIL_NAME[preview.kind];
    const { sent, failed } = await sendAuthorLetters(preview.kind, letterRecipients(preview.form), letterPaper(preview.form, preview.id));
    setSending(false);
    setPreview(null);
    if (sent.length) setSentTo((m) => ({ ...m, [`${preview.id}:${preview.kind}`]: sent }));
    setError(failed.length ? `The ${name.toLowerCase()} could not be sent to ${failed.join(", ")}. Check EmailJS → Email History.` : "");
    setNotice(sent.length ? <>{name} for <strong>{preview.id}</strong> sent to {sent.join(", ")}.</> : "");
  }

  const loadList = useCallback(async () => {
    const data = await api<{ papers: Row[]; otherIds: string[] }>("/api/admin/papers");
    setRows(data.papers);
    setOtherIds(data.otherIds);
  }, []);

  useEffect(() => {
    if (!ready) return;
    api<Me>("/api/admin/me")
      .then((m) => {
        setMe(m);
        if (m.admin) loadList().catch((e) => setError((e as Error).message));
      })
      .catch(() => setMe({ signedIn: !!user, email: user?.email ?? null, admin: false, configured: false }));
  }, [ready, user, loadList]);

  /** Next free article number in an issue, counting papers on the site and in the portal. */
  const nextNumber = useCallback(
    (volume: number, issue: number, except?: string) => {
      const prefix = `${volumeYear(volume)}-v${volume}-i${issue}-`;
      const ids = new Set([...otherIds, ...ARTICLES.map((a) => a.id), ...rows.map((r) => r.id)]);
      if (except) ids.delete(except);
      let max = 0;
      for (const id of ids) if (id.startsWith(prefix)) max = Math.max(max, parseInt(id.slice(prefix.length), 10) || 0);
      return max + 1;
    },
    [otherIds, rows],
  );

  const startNew = () => {
    setError("");
    setNotice("");
    setFile(null);
    const v = CURRENT_ISSUE.volume;
    const i = CURRENT_ISSUE.issue;
    setEditing({ form: emptyForm(v, i, nextNumber(v, i), CURRENT_ISSUE.published), status: "draft" });
  };

  const startEdit = (r: Row) => {
    setError("");
    setNotice("");
    setFile(null);
    setEditing({ form: r.form, previousId: r.id, status: r.status, pdfName: r.pdfName });
  };

  const set = <K extends keyof PortalForm>(key: K, value: PortalForm[K]) =>
    setEditing((e) => (e ? { ...e, form: { ...e.form, [key]: value } } : e));
  const setAuthor = (i: number, patch: Partial<PortalAuthor>) =>
    setEditing((e) =>
      e
        ? {
            ...e,
            form: {
              ...e.form,
              authors: e.form.authors.map((a, j) =>
                j === i ? { ...a, ...patch } : patch.corresponding ? { ...a, corresponding: false } : a,
              ),
            },
          }
        : e,
    );

  const problems = useMemo(() => (editing ? validateForm(editing.form) : []), [editing]);
  const idTaken = useMemo(() => {
    if (!editing) return false;
    const id = articleId(editing.form);
    return id !== editing.previousId && (otherIds.includes(id) || rows.some((r) => r.id === id));
  }, [editing, otherIds, rows]);

  async function save(status: "draft" | "published") {
    if (!editing) return;
    setError("");
    setNotice("");
    if (problems.length) return setError(problems.join(" "));
    if (idTaken) return setError(`Article ${articleId(editing.form)} already exists. Choose another article number.`);
    setBusy(true);
    try {
      const res = await api<{ id: string; status: string }>("/api/admin/papers", {
        method: "POST",
        body: JSON.stringify({ form: editing.form, status, previousId: editing.previousId }),
      });
      if (file) {
        const fd = new FormData();
        fd.append("file", file);
        await api(`/api/admin/papers/pdf?id=${encodeURIComponent(res.id)}`, { method: "POST", body: fd });
      }
      const firstPublish = res.status === "published" && editing.status !== "published";
      const savedForm = editing.form;
      await loadList();
      setEditing(null);
      setFile(null);
      setNotice(
        res.status === "published" ? (
          <>
            <strong>{res.id}</strong> is published. It appears on the website within about a minute (reload the page):{" "}
            <a className="underline" href={`#/article/${res.id}`}>open the article</a>.
          </>
        ) : (
          <>
            <strong>{res.id}</strong> is saved as a draft. Drafts are not shown on the website.
          </>
        ),
      );
      if (firstPublish && emailjsEnabled() && letterRecipients(savedForm).length) openPreview(res.id, savedForm);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function setStatus(r: Row, status: "draft" | "published") {
    setBusy(true);
    setError("");
    try {
      await api("/api/admin/papers", { method: "POST", body: JSON.stringify({ form: r.form, status, previousId: r.id }) });
      await loadList();
      setNotice(<><strong>{r.id}</strong> {status === "published" ? "is published (visible within about a minute)." : "is now a draft and hidden from the website."}</>);
      if (status === "published" && r.status !== "published" && emailjsEnabled() && letterRecipients(r.form).length) openPreview(r.id, r.form);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(r: Row) {
    if (!window.confirm(`Delete ${r.id} — "${r.form.title}"?\n\nThis removes it from the website and cannot be undone.`)) return;
    setBusy(true);
    try {
      await api(`/api/admin/papers?id=${encodeURIComponent(r.id)}`, { method: "DELETE" });
      await loadList();
      setNotice(<><strong>{r.id}</strong> was deleted.</>);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function removePdf() {
    if (!editing?.previousId) return;
    await api(`/api/admin/papers/pdf?id=${encodeURIComponent(editing.previousId)}`, { method: "DELETE" });
    setEditing({ ...editing, pdfName: null });
    await loadList();
  }

  /* ---------- access ---------- */
  const shell = (body: ReactNode) => (
    <div>
      <section className="bg-primary text-primary-foreground">
        <div className="container mx-auto px-4 py-10">
          <div className="font-sans text-xs uppercase tracking-widest text-accent mb-2">Editorial office</div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold">Admin portal</h1>
          <p className="mt-2 font-sans text-sm text-primary-foreground/80">Add papers to any volume and issue, and publish them on the website.</p>
        </div>
      </section>
      <section className="container mx-auto px-4 py-8">{body}</section>
    </div>
  );

  const previewModal = preview && (() => {
        const to = letterRecipients(preview.form);
        const first = preview.form.authors[0];
        const who = to[Math.min(preview.who, to.length - 1)] ?? { ...(first ?? {}), name: first?.name || "Author name", email: "" };
        const msg = who ? authorLetter(preview.kind, who, letterPaper(preview.form, preview.id)) : null;
        const name = MAIL_NAME[preview.kind];
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label={`${name} preview`}>
            <div className="flex max-h-[92vh] w-full max-w-3xl flex-col rounded-md bg-white shadow-xl">
              <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
                <div className="font-sans">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs uppercase tracking-widest text-accent">Preview:</span>
                    {(Object.keys(MAIL_NAME) as MailKind[]).map((k) => (
                      <button
                        key={k}
                        disabled={sending}
                        className={`rounded-sm px-2 py-0.5 text-xs ${k === preview.kind ? "bg-primary text-primary-foreground" : "bg-gray-100 text-gray-700"}`}
                        onClick={() => setPreview({ ...preview, kind: k })}
                      >
                        {MAIL_NAME[k]}
                      </button>
                    ))}
                  </div>
                  <div className="mt-1 text-sm text-gray-700">
                    <b>From:</b> Journal of Economic Research &lt;no-reply@jer-journal.org&gt;
                  </div>
                  <div className="text-sm text-gray-700">
                    <b>To:</b> {to.length ? to.map((a) => `${a.name} <${a.email.trim()}>`).join(", ") : "(no author email address yet)"}
                  </div>
                  {msg && <div className="text-sm text-gray-700"><b>Subject:</b> {msg.subject}</div>}
                </div>
                <button aria-label="Close" className="text-gray-500 hover:text-gray-800" disabled={sending} onClick={() => setPreview(null)}>
                  <X className="h-5 w-5" />
                </button>
              </div>
              {to.length > 1 && (
                <div className="flex flex-wrap items-center gap-2 border-b border-border px-5 py-2 font-sans text-xs text-gray-600">
                  Each author gets a personal copy. Showing the copy for:
                  {to.map((a, i) => (
                    <button
                      key={a.email}
                      className={`rounded-sm px-2 py-0.5 ${i === preview.who ? "bg-primary text-primary-foreground" : "bg-gray-100"}`}
                      onClick={() => setPreview({ ...preview, who: i })}
                    >
                      {a.name || a.email}
                    </button>
                  ))}
                </div>
              )}
              <iframe title={name} className="min-h-[50vh] w-full flex-1 bg-[#eceff1]" sandbox="" srcDoc={msg?.html ?? ""} />
              <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border px-5 py-3">
                <Button variant="ghost" disabled={sending} onClick={() => setPreview(null)}>
                  {preview.sendable ? "Not now" : "Close"}
                </Button>
                {preview.sendable ? (
                  <Button disabled={sending || !to.length} onClick={sendLetter}>
                    {sending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                    Send {name.toLowerCase()}{to.length > 1 ? ` to ${to.length} authors` : ""}
                  </Button>
                ) : (
                  <span className="font-sans text-xs text-gray-500">Preview only. You can send it after the paper is published.</span>
                )}
              </div>
            </div>
          </div>
        );
  })();

  if (!ready || !me) return shell(<p className="font-sans text-sm text-gray-500 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading…</p>);
  if (!me.signedIn)
    return shell(
      <div className="max-w-md bg-card border border-border rounded-md p-6">
        <Lock className="w-6 h-6 text-accent" />
        <p className="mt-3 font-sans text-sm">Sign in with your editor account to use the admin portal.</p>
        <Button className="mt-4" onClick={() => openAuth("signin", "Sign in with your editor account.")}>Sign in</Button>
      </div>,
    );
  if (!me.admin)
    return shell(
      <div className="max-w-xl bg-card border border-border rounded-md p-6 font-sans text-sm space-y-2">
        <Lock className="w-6 h-6 text-accent" />
        <p>
          <strong>{me.email}</strong> is not an editor account.
        </p>
        {!me.configured && (
          <p className="text-gray-600">
            Admin access is not set up yet. In Vercel → project <em>jerjournal</em> → Settings → Environment Variables, add{" "}
            <code className="bg-secondary px-1">ADMIN_EMAILS</code> with the editors&apos; email addresses (comma-separated), then redeploy.
          </p>
        )}
      </div>,
    );

  /* ---------- editor ---------- */
  if (editing) {
    const f = editing.form;
    const id = articleId(f);
    return shell(
      <div className="max-w-4xl">
        <div className="flex items-center justify-between gap-3 mb-6">
          <h2 className="font-serif text-2xl font-bold text-primary">{editing.previousId ? `Edit ${editing.previousId}` : "Add a paper"}</h2>
          <Button variant="ghost" onClick={() => setEditing(null)}>
            <X className="w-4 h-4 mr-1" /> Close
          </Button>
        </div>

        <div className="space-y-8">
          {/* Placement */}
          <fieldset className="grid sm:grid-cols-4 gap-4 bg-card border border-border rounded-md p-5">
            <legend className="px-2 font-sans text-sm font-semibold text-primary">Volume and issue</legend>
            <Field label="Volume" hint={`Volume ${f.volume} = ${volumeYear(f.volume)}`}>
              <Input
                type="number"
                min={1}
                max={99}
                value={f.volume}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setEditing({ ...editing, form: { ...f, volume: v, number: nextNumber(v, f.issue, editing.previousId) } });
                }}
              />
            </Field>
            <Field label="Issue">
              <Input
                type="number"
                min={1}
                max={9}
                value={f.issue}
                onChange={(e) => {
                  const i = Number(e.target.value);
                  setEditing({ ...editing, form: { ...f, issue: i, number: nextNumber(f.volume, i, editing.previousId) } });
                }}
              />
            </Field>
            <Field label="Article number" hint="Suggested: the next free number">
              <Input type="number" min={1} max={99} value={f.number} onChange={(e) => set("number", Number(e.target.value))} />
            </Field>
            <Field label="Article ID" hint={idTaken ? <span className="text-red-600">Already used — change the number</span> : "Used in the page address"}>
              <Input value={id} readOnly className="font-mono text-xs bg-secondary" />
            </Field>
            <Field label="Issue published" hint="Date of the issue">
              <Input type="date" value={f.published} onChange={(e) => set("published", e.target.value)} />
            </Field>
            <Field label="Published online">
              <Input type="date" value={f.publishedOnline} onChange={(e) => set("publishedOnline", e.target.value)} />
            </Field>
            <Field label="Received">
              <Input type="date" value={f.received} onChange={(e) => set("received", e.target.value)} />
            </Field>
            <Field label="Accepted">
              <Input type="date" value={f.accepted} onChange={(e) => set("accepted", e.target.value)} />
            </Field>
          </fieldset>

          {/* Article */}
          <fieldset className="grid sm:grid-cols-4 gap-4 bg-card border border-border rounded-md p-5">
            <legend className="px-2 font-sans text-sm font-semibold text-primary">Article</legend>
            <Field label="Title *" className="sm:col-span-4">
              <Textarea rows={2} value={f.title} onChange={(e) => set("title", e.target.value)} />
            </Field>
            <Field label="Article type">
              <select
                value={f.type}
                onChange={(e) => set("type", e.target.value as PortalForm["type"])}
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
              >
                {TYPES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </Field>
            <Field label="Pages" hint='e.g. "45–72"'>
              <Input value={f.pages} onChange={(e) => set("pages", e.target.value)} placeholder="1–20" />
            </Field>
            <Field
              label="DOI"
              className="sm:col-span-2"
              hint={
                <>
                  Leave blank to use <span className="font-mono">{defaultDoi(f)}</span>. A DOI opens at doi.org only after it is registered with Crossref.
                </>
              }
            >
              <Input value={f.doi} onChange={(e) => set("doi", e.target.value.replace(/^https?:\/\/(dx\.)?doi\.org\//, ""))} placeholder={defaultDoi(f)} className="font-mono text-sm" />
            </Field>
            <Field label="Abstract *" className="sm:col-span-4">
              <Textarea rows={7} value={f.abstract} onChange={(e) => set("abstract", e.target.value)} />
            </Field>
            <Field label="Keywords" hint="Separate with commas" className="sm:col-span-3">
              <Input value={f.keywords} onChange={(e) => set("keywords", e.target.value)} />
            </Field>
            <Field label="JEL codes" hint="e.g. O33, L26">
              <Input value={f.jelCodes} onChange={(e) => set("jelCodes", e.target.value)} />
            </Field>
          </fieldset>

          {/* Authors */}
          <fieldset className="bg-card border border-border rounded-md p-5 space-y-4">
            <legend className="px-2 font-sans text-sm font-semibold text-primary">Authors</legend>
            {f.authors.map((a, i) => (
              <div key={i} className="grid sm:grid-cols-4 gap-3 border-b border-border pb-4 last:border-0">
                <div className="sm:col-span-4 flex items-center justify-between">
                  <span className="font-sans text-xs font-semibold text-gray-600">Author {i + 1}</span>
                  <div className="flex items-center gap-4">
                    <label className="font-sans text-xs flex items-center gap-1.5">
                      <input type="radio" name="corresponding" checked={a.corresponding} onChange={() => setAuthor(i, { corresponding: true })} />
                      Corresponding author
                    </label>
                    {f.authors.length > 1 && (
                      <button type="button" className="text-xs text-red-600 hover:underline" onClick={() => set("authors", f.authors.filter((_, j) => j !== i))}>
                        Remove
                      </button>
                    )}
                  </div>
                </div>
                <Field label="Title" hint="e.g. Dr.">
                  <Input value={a.title} onChange={(e) => setAuthor(i, { title: e.target.value })} />
                </Field>
                <Field label="Name *" className="sm:col-span-2">
                  <Input value={a.name} onChange={(e) => setAuthor(i, { name: e.target.value })} />
                </Field>
                <Field label="Role" hint="e.g. Research scholar">
                  <Input value={a.role} onChange={(e) => setAuthor(i, { role: e.target.value })} />
                </Field>
                <Field label="Email" className="sm:col-span-2">
                  <Input type="email" value={a.email} onChange={(e) => setAuthor(i, { email: e.target.value })} />
                </Field>
                <Field label="Department" className="sm:col-span-2">
                  <Input value={a.department} onChange={(e) => setAuthor(i, { department: e.target.value })} />
                </Field>
                <Field label="Institution *" className="sm:col-span-2">
                  <Input value={a.institution} onChange={(e) => setAuthor(i, { institution: e.target.value })} />
                </Field>
                <Field label="City">
                  <Input value={a.city} onChange={(e) => setAuthor(i, { city: e.target.value })} />
                </Field>
                <Field label="Country">
                  <Input value={a.country} onChange={(e) => setAuthor(i, { country: e.target.value })} />
                </Field>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => set("authors", [...f.authors, emptyAuthor()])}>
              <Plus className="w-4 h-4 mr-1" /> Add author
            </Button>
          </fieldset>

          {/* Text */}
          <fieldset className="bg-card border border-border rounded-md p-5 space-y-4">
            <legend className="px-2 font-sans text-sm font-semibold text-primary">Full text, PDF and references</legend>
            <Field
              label="Full text"
              hint={
                <>
                  Paste the paper. Separate paragraphs with a blank line. Put each heading on its own line with its number, e.g. “1. Introduction”, “2.1 Data”, “I. Introduction”.
                  Leave empty for an abstract-only paper (shown with a lock: “Full text available with the author’s permission”).
                </>
              }
            >
              <Textarea rows={14} value={f.fullText} onChange={(e) => set("fullText", e.target.value)} className="font-serif text-sm" />
            </Field>
            <Field label="PDF of the paper (optional, under 4 MB)" hint="Shown to readers in the PDF view instead of the site-generated PDF.">
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 cursor-pointer rounded-md border border-input px-3 py-1.5 text-sm hover:bg-secondary">
                  <Upload className="w-4 h-4" /> {file ? file.name : "Choose PDF"}
                  <input type="file" accept="application/pdf" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
                </label>
                {file && (
                  <button type="button" className="text-xs text-gray-600 hover:underline" onClick={() => setFile(null)}>
                    Clear
                  </button>
                )}
                {!file && editing.pdfName && (
                  <span className="font-sans text-xs text-gray-600 flex items-center gap-2">
                    <FileText className="w-4 h-4" /> Current: {editing.pdfName}
                    <button type="button" className="text-red-600 hover:underline" onClick={removePdf}>
                      Remove
                    </button>
                  </span>
                )}
              </div>
            </Field>
            <Field label="References" hint="One per line, in citation order ([1] is the first line). Citations in the text such as [3] link to them.">
              <Textarea rows={8} value={f.references} onChange={(e) => set("references", e.target.value)} className="text-sm" />
            </Field>
            <div className="grid sm:grid-cols-3 gap-4">
              <Field label="Acknowledgements">
                <Textarea rows={3} value={f.acknowledgments} onChange={(e) => set("acknowledgments", e.target.value)} />
              </Field>
              <Field label="Funding">
                <Textarea rows={3} value={f.funding} onChange={(e) => set("funding", e.target.value)} />
              </Field>
              <Field label="Data availability">
                <Textarea rows={3} value={f.dataAvailability} onChange={(e) => set("dataAvailability", e.target.value)} />
              </Field>
            </div>
          </fieldset>

          {error && <p className="font-sans text-sm text-red-700 bg-red-50 border border-red-200 rounded-md p-3">{error}</p>}

          <div className="flex flex-wrap items-center gap-3">
            <Button disabled={busy} onClick={() => save("published")}>
              {busy && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Publish on the website
            </Button>
            <Button disabled={busy} variant="outline" onClick={() => save("draft")}>
              Save as draft
            </Button>
            <Button variant="outline" onClick={() => openPreview(articleId(editing.form), editing.form, editing.status === "published")}>
              <Mail className="w-4 h-4 mr-2" /> Preview mails
            </Button>
            <Button disabled={busy} variant="ghost" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            {problems.length > 0 && <span className="font-sans text-xs text-gray-500">To publish: {problems[0]}</span>}
            {problems.length === 0 && editing.status !== "published" && emailjsEnabled() && (
              <span className="font-sans text-xs text-gray-500">After publishing you will see the acceptance mail to preview and send.</span>
            )}
          </div>
        </div>
        {previewModal}
      </div>,
    );
  }

  /* ---------- list ---------- */
  return shell(
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 className="font-serif text-2xl font-bold text-primary">Papers added in the portal</h2>
        <Button onClick={startNew}>
          <FilePlus2 className="w-4 h-4 mr-2" /> Add a paper
        </Button>
      </div>
      {notice && <p className="mb-4 font-sans text-sm text-green-800 bg-green-50 border border-green-200 rounded-md p-3">{notice}</p>}
      {error && <p className="mb-4 font-sans text-sm text-red-700 bg-red-50 border border-red-200 rounded-md p-3">{error}</p>}
      {rows.length === 0 ? (
        <p className="font-sans text-sm text-gray-600 bg-card border border-border rounded-md p-6">
          No papers yet. Click <strong>Add a paper</strong> to add one to any volume and issue. Papers added earlier through Sanity Studio stay in Studio.
        </p>
      ) : (
        <div className="overflow-x-auto bg-card border border-border rounded-md">
          <table className="w-full font-sans text-sm">
            <thead className="bg-secondary/60 text-left text-xs text-gray-600">
              <tr>
                <th className="px-3 py-2">Article</th>
                <th className="px-3 py-2">Title</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">PDF</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-border align-top">
                  <td className="px-3 py-2 font-mono text-xs whitespace-nowrap">
                    {r.id}
                    <div className="font-sans text-[11px] text-gray-500">
                      Vol. {r.form.volume}, No. {r.form.issue}
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <div className="font-serif">{r.form.title}</div>
                    <div className="text-xs text-gray-500">{r.form.authors.map((a) => a.name).join(", ")}</div>
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={`inline-block rounded-sm px-1.5 py-0.5 text-[11px] font-semibold ${
                        r.status === "published" ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {r.status === "published" ? "Published" : "Draft"}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-xs text-gray-600">{r.pdfName ? `${(Number(r.pdfSize) / 1048576).toFixed(2)} MB` : "—"}</td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap justify-end gap-1">
                      <Button size="sm" variant="outline" onClick={() => startEdit(r)}>
                        <Pencil className="w-3.5 h-3.5 mr-1" /> Edit
                      </Button>
                      {r.status === "published" ? (
                        <>
                          <Button size="sm" variant="outline" onClick={() => navigate("article", { articleId: r.id })}>
                            <ExternalLink className="w-3.5 h-3.5 mr-1" /> View
                          </Button>
                          {emailjsEnabled() &&
                            (["combined", "publication"] as MailKind[]).map((k) => (
                              <Button
                                key={k}
                                size="sm"
                                variant="outline"
                                disabled={busy || !letterRecipients(r.form).length}
                                title={letterRecipients(r.form).length ? `Preview and send the ${MAIL_NAME[k].toLowerCase()}` : "No author has an email address"}
                                onClick={() => openPreview(r.id, r.form, true, k)}
                              >
                                <Mail className="w-3.5 h-3.5 mr-1" /> {MAIL_NAME[k]}
                                {sentTo[`${r.id}:${k}`] ? " ✓" : ""}
                              </Button>
                            ))}
                          <Button size="sm" variant="ghost" disabled={busy} onClick={() => setStatus(r, "draft")}>
                            Unpublish
                          </Button>
                        </>
                      ) : (
                        <Button size="sm" variant="ghost" disabled={busy} onClick={() => setStatus(r, "published")}>
                          Publish
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" disabled={busy} className="text-red-600" onClick={() => remove(r)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {previewModal}
      <p className="mt-4 font-sans text-xs text-gray-500">
        Published papers appear on the website within about a minute (reload the page). Papers from Sanity Studio are not listed here.
      </p>
    </div>,
  );
}
