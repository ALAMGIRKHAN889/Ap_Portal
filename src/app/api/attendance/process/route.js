import path from "node:path";
import { guard } from "@/lib/auth";
import { fail, json } from "@/lib/http";
import { checkExcelFile } from "@/lib/excel/common";
import { processWorkbook } from "@/lib/excel/clean";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req) {
  const g = await guard();
  if (g.error) return g.error;

  let form;
  try {
    form = await req.formData();
  } catch {
    return fail("Could not read the uploaded file.");
  }

  const file = form.get("excelFile");
  const problem = checkExcelFile(file);
  if (problem) return fail(problem);

  try {
    const result = processWorkbook(Buffer.from(await file.arrayBuffer()));
    const safeName = path.parse(file.name).name.replace(/[^a-zA-Z0-9_-]/g, "_") || "attendance";
    return json({
      fileName: `${safeName}_processed.xlsx`,
      fileBase64: result.buffer.toString("base64"),
      stats: result.stats,
      preview: result.preview,
    });
  } catch (err) {
    console.error("[attendance]", err);
    return fail(err.message || "Excel processing failed.", 500);
  }
}
