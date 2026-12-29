// Papers added in the admin portal, read from the database for the live site.
import { db } from "@/lib/db";
import { formToSpec, type PortalForm } from "@/lib/portal-form";
import type { PaperSpec } from "@/data/paper-spec";

/** URL of a portal paper's uploaded PDF. */
export const portalPdfUrl = (id: string) => `/api/paper-pdf?id=${encodeURIComponent(id)}`;

/** Published portal papers (empty when the database can't be reached). */
export async function fetchPortalPapers(): Promise<PaperSpec[]> {
  try {
    const rows = await db.portalPaper.findMany({
      where: { status: "published" },
      select: { id: true, form: true, pdfSize: true },
      orderBy: { id: "asc" },
    });
    return rows.map((r) => formToSpec(r.form as unknown as PortalForm, r.pdfSize ? { url: portalPdfUrl(r.id), size: r.pdfSize } : undefined));
  } catch (e) {
    console.error("Portal papers unavailable:", e);
    return [];
  }
}
