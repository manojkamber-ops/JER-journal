import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getAdmin } from "@/lib/admin";
import { jsonError } from "@/lib/auth";
import { articleId, validateForm, type PortalForm } from "@/lib/portal-form";
import { fetchSanityPapers } from "@/lib/sanity-papers";
import { RESEARCH_PAPERS } from "@/data/journal";

// Admin portal: list, save (create/update) and delete the papers added through the portal.

async function takenElsewhere() {
  const sanity = (await fetchSanityPapers()) ?? [];
  return new Set([...sanity.map((p) => p.id), ...RESEARCH_PAPERS.map((p) => p.id)]);
}

export async function GET() {
  const { admin } = await getAdmin();
  if (!admin) return jsonError("Not allowed.", 403);
  const rows = await db.portalPaper.findMany({
    select: { id: true, status: true, form: true, pdfName: true, pdfSize: true, updatedAt: true },
    orderBy: { id: "desc" },
  });
  return NextResponse.json({ papers: rows, otherIds: [...(await takenElsewhere())] });
}

export async function POST(req: Request) {
  const { user, admin } = await getAdmin();
  if (!admin) return jsonError("Not allowed.", 403);
  const body = (await req.json().catch(() => null)) as { form?: PortalForm; status?: string; previousId?: string } | null;
  const form = body?.form;
  if (!form) return jsonError("Missing paper details.");
  form.volume = Number(form.volume);
  form.issue = Number(form.issue);
  form.number = Number(form.number);
  const errors = validateForm(form);
  if (errors.length) return jsonError(errors.join(" "));
  const id = articleId(form);
  const status = body?.status === "published" ? "published" : "draft";
  if ((await takenElsewhere()).has(id)) return jsonError(`Article ${id} already exists on the site. Choose another article number.`);
  // editingId: the paper being edited (absent for a new paper). Another paper's id is never overwritten.
  const editingId = body?.previousId || undefined;
  if (editingId !== id && (await db.portalPaper.findUnique({ where: { id }, select: { id: true } })))
    return jsonError(`Article ${id} already exists in the portal. Choose another article number.`);
  const previousId = editingId && editingId !== id ? editingId : undefined;

  if (previousId) {
    // Article number, volume or issue changed: move the record (and its PDF) to the new id
    const old = await db.portalPaper.findUnique({ where: { id: previousId } });
    await db.$transaction([
      db.portalPaper.create({
        data: { id, status, form: form as object, pdf: old?.pdf, pdfName: old?.pdfName, pdfSize: old?.pdfSize, createdBy: old?.createdBy ?? user!.email },
      }),
      db.portalPaper.deleteMany({ where: { id: previousId } }),
    ]);
  } else {
    await db.portalPaper.upsert({
      where: { id },
      create: { id, status, form: form as object, createdBy: user!.email },
      update: { status, form: form as object },
    });
  }
  revalidatePath("/");
  return NextResponse.json({ id, status });
}

export async function DELETE(req: Request) {
  const { admin } = await getAdmin();
  if (!admin) return jsonError("Not allowed.", 403);
  const id = new URL(req.url).searchParams.get("id") ?? "";
  await db.portalPaper.deleteMany({ where: { id } });
  revalidatePath("/");
  return NextResponse.json({ deleted: id });
}
