import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { fail } from "@/lib/http";
import { checkExcelFile } from "@/lib/excel/common";
import { buildSAR } from "@/lib/excel/sar";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Step 2: build the final SAR file (SAR + processed attendance).
export async function POST(req) {
  const g = await guard();
  if (g.error) return g.error;

  let form;
  try {
    form = await req.formData();
  } catch {
    return fail("Could not read the uploaded files.");
  }

  const sar = form.get("sarFile");
  const att = form.get("attendanceFile");
  const problem = checkExcelFile(sar, "SAR file") || checkExcelFile(att, "processed attendance file");
  if (problem) return fail(problem);

  try {
    const { buffer, fileName, stats } = await buildSAR(
      Buffer.from(await sar.arrayBuffer()),
      Buffer.from(await att.arrayBuffer()),
      { studentIdCol: form.get("studentIdCol"), classAttendanceCol: form.get("classAttendanceCol") }
    );

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "X-SAR-File-Name": fileName,
        "X-SAR-Stats": JSON.stringify(stats),
      },
    });
  } catch (err) {
    console.error("[sar]", err);
    return fail(err.message || "SAR generation failed.", err.status || 500, err.extra || {});
  }
}
