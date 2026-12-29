import { db } from "@/lib/db";

// Public PDF of a published portal paper: /api/paper-pdf?id=<article id>
async function load(req: Request) {
  const id = new URL(req.url).searchParams.get("id") ?? "";
  return db.portalPaper
    .findFirst({ where: { id, status: "published", pdfSize: { not: null } }, select: { id: true, pdf: true, pdfSize: true } })
    .catch(() => null);
}

const headers = (id: string, size: number) => ({
  "Content-Type": "application/pdf",
  "Content-Length": String(size),
  "Content-Disposition": `inline; filename="JER-${id}.pdf"`,
  "Cache-Control": "public, max-age=300",
});

export async function GET(req: Request) {
  const row = await load(req);
  if (!row?.pdf) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(row.pdf), { headers: headers(row.id, row.pdf.length) });
}

export async function HEAD(req: Request) {
  const row = await load(req);
  if (!row?.pdf) return new Response(null, { status: 404 });
  return new Response(null, { headers: headers(row.id, row.pdf.length) });
}
