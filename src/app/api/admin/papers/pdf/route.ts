import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getAdmin } from "@/lib/admin";
import { jsonError } from "@/lib/auth";

// Upload (POST, form field "file") or remove (DELETE) the PDF of a portal paper: ?id=<article id>.
// Vercel limits request bodies to about 4.5 MB, so PDFs must be under 4 MB.
const MAX = 4 * 1024 * 1024;

export async function POST(req: Request) {
  const { admin } = await getAdmin();
  if (!admin) return jsonError("Not allowed.", 403);
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!(await db.portalPaper.findUnique({ where: { id }, select: { id: true } }))) return jsonError("Save the paper first.", 404);
  const file = (await req.formData()).get("file");
  if (!(file instanceof File) || !file.size) return jsonError("Choose a PDF file.");
  if (file.size > MAX) return jsonError("The PDF is larger than 4 MB. Compress it and try again.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!(bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46)) return jsonError("That file is not a PDF.");
  await db.portalPaper.update({ where: { id }, data: { pdf: bytes, pdfName: file.name, pdfSize: file.size } });
  revalidatePath("/");
  return NextResponse.json({ id, pdfName: file.name, pdfSize: file.size });
}

export async function DELETE(req: Request) {
  const { admin } = await getAdmin();
  if (!admin) return jsonError("Not allowed.", 403);
  const id = new URL(req.url).searchParams.get("id") ?? "";
  await db.portalPaper.updateMany({ where: { id }, data: { pdf: null, pdfName: null, pdfSize: null } });
  revalidatePath("/");
  return NextResponse.json({ id });
}
