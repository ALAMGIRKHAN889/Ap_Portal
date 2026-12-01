import { guard } from "@/lib/auth";
import { fail, json } from "@/lib/http";
import { checkExcelFile } from "@/lib/excel/common";
import { inspectSar } from "@/lib/excel/sar";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Step 1: look at the SAR file and tell the page which columns were detected.
export async function POST(req) {
  const g = await guard();
  if (g.error) return g.error;

  let form;
  try {
    form = await req.formData();
  } catch {
    return fail("Could not read the uploaded file.");
  }

  const file = form.get("sarFile");
  const problem = checkExcelFile(file, "SAR file");
  if (problem) return fail(problem);

  try {
    return json(await inspectSar(Buffer.from(await file.arrayBuffer())));
  } catch (err) {
    return fail(err.message || "Could not read the SAR file.", err.status || 500, err.extra || {});
  }
}
