import ExcelJS from "exceljs";
import { requiredHeaders, normalizeHeader, columnNumberToLetter, httpError } from "./common";

/* ------------------------------------------------------------------ *
 *  SAR  =  user's SAR file + processed attendance file
 *   adds  "Portal" = COUNTIF(attendance Student Id column, SAR Student Id)
 *   adds  "Diff"   = Class Attendance - Portal
 * ------------------------------------------------------------------ */

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function currentMonthYear() {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Karachi", year: "numeric", month: "numeric" }).formatToParts(new Date());
  const year = Number(parts.find((p) => p.type === "year").value);
  const month = Number(parts.find((p) => p.type === "month").value);
  return { year, month, monthName: MONTHS[month - 1] };
}

function cellText(cell) {
  let v = cell ? cell.value : null;
  if (v && typeof v === "object") {
    if (v.result !== undefined) v = v.result;
    else if (v.richText) v = v.richText.map((t) => t.text).join("");
    else if (v.text !== undefined) v = v.text;
    else if (v instanceof Date) v = v.toISOString().slice(0, 10);
  }
  return v === null || v === undefined ? "" : String(v).trim();
}

function cellNumber(cell) {
  let v = cell ? cell.value : null;
  if (v && typeof v === "object" && v.result !== undefined) v = v.result;
  const n = Number(v);
  return v === null || v === "" || v === undefined || isNaN(n) ? 0 : n;
}

async function loadWorkbook(buffer, label) {
  const wb = new ExcelJS.Workbook();
  try {
    await wb.xlsx.load(buffer);
  } catch {
    throw httpError(422, `The ${label} could not be read. Please upload a valid .xlsx file.`);
  }
  if (!wb.worksheets.length) throw httpError(422, `The ${label} has no worksheet.`);
  return wb;
}

// Find the header row of the SAR sheet and guess the Student Id / Class Attendance columns.
function inspectSarSheet(ws) {
  const maxScan = Math.min(ws.rowCount, 40);
  let best = null;
  for (let r = 1; r <= maxScan; r++) {
    const row = ws.getRow(r);
    const headers = [];
    row.eachCell({ includeEmpty: false }, (cell, c) => {
      const t = cellText(cell);
      if (t) headers.push({ col: c, name: t });
    });
    const idCol =
      headers.find((h) => /^(student\s*id|studentid|std\s*id|stud\.?\s*id|enrol?l?ment\s*(id|no|number)|roll\s*(no|number)?)$/i.test(h.name.replace(/[._]/g, " ").trim())) ||
      headers.find((h) => /student.*id|id.*student/i.test(h.name));
    if (idCol) { best = { headerRow: r, headers, idCol: idCol.col }; break; }
    if (!best && headers.length >= 3) best = { headerRow: r, headers, idCol: null };
  }
  if (!best) throw httpError(422, "Could not find a header row in the SAR file.");
  const att =
    best.headers.find((h) => /class.*attend|attend.*class/i.test(h.name)) ||
    best.headers.find((h) => /class.*(day|present)|(day|present).*class/i.test(h.name)) ||
    best.headers.find((h) => /attend|present/i.test(h.name) && !/portal|diff/i.test(h.name));
  best.attCol = att ? att.col : null;
  return best;
}

export async function inspectSar(buffer) {
  const wb = await loadWorkbook(buffer, "SAR file");
  const ws = wb.worksheets[0];
  const info = inspectSarSheet(ws);
  return {
    sheet: ws.name,
    headerRow: info.headerRow,
    columns: info.headers.map((h) => ({ index: h.col, letter: columnNumberToLetter(h.col), name: h.name })),
    studentIdCol: info.idCol,
    classAttendanceCol: info.attCol,
  };
}

// Reads the processed attendance file and returns its rows (all 7 required columns must be present).
async function readProcessedAttendance(buffer) {
  const wb = await loadWorkbook(buffer, "attendance file");
  const ws = wb.worksheets[0];
  const headerRow = ws.getRow(1);
  const idx = {};
  const missing = [];
  const present = new Map();
  headerRow.eachCell({ includeEmpty: false }, (cell, c) => present.set(normalizeHeader(cellText(cell)), c));
  for (const h of requiredHeaders) {
    const c = present.get(normalizeHeader(h));
    if (!c) missing.push(h);
    else idx[h] = c;
  }
  if (missing.length) {
    throw httpError(
      422,
      "The attendance file is not a processed file (missing columns: " + missing.join(", ") +
        "). Please create it on the Attendance Cleaning page first, then upload it here.",
      { goCleaner: true }
    );
  }
  const rows = [];
  ws.eachRow({ includeEmpty: false }, (row, r) => {
    if (r === 1) return;
    const out = requiredHeaders.map((h) => cellText(row.getCell(idx[h])));
    if (out.some((v) => v !== "")) rows.push(out);
  });
  if (!rows.length) throw httpError(422, "The attendance file has no data rows.");
  return rows;
}

export async function buildSAR(sarBuffer, attBuffer, opts = {}) {
  const attRows = await readProcessedAttendance(attBuffer);

  const wb = await loadWorkbook(sarBuffer, "SAR file");
  const ws = wb.worksheets[0];
  const info = inspectSarSheet(ws);
  const idCol = Number(opts.studentIdCol) || info.idCol;
  const attCol = Number(opts.classAttendanceCol) || info.attCol;
  if (!idCol) throw httpError(422, "Student Id column was not found in the SAR file.", { needColumns: true });
  if (!attCol) throw httpError(422, "Class Attendance column was not found in the SAR file.", { needColumns: true });
  if (idCol === attCol) throw httpError(422, "Student Id and Class Attendance must be different columns.", { needColumns: true });

  // 1) Copy the processed attendance into a new sheet inside the SAR workbook,
  //    so the COUNTIF formulas keep working after download.
  let sheetName = "Attendance";
  let n = 2;
  while (wb.getWorksheet(sheetName)) sheetName = "Attendance_" + n++;
  const wa = wb.addWorksheet(sheetName);
  wa.addRow(requiredHeaders);
  const counts = new Map();
  for (const r of attRows) {
    wa.addRow(r);
    const key = r[1].toLowerCase();
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  wa.getRow(1).font = { bold: true };
  wa.views = [{ state: "frozen", ySplit: 1 }];
  [9, 16, 28, 16, 20, 40, 28].forEach((w, i) => (wa.getColumn(i + 1).width = w));
  const lastAttRow = attRows.length + 1;
  const attIdRange = `'${sheetName}'!$B$2:$B$${lastAttRow}`;

  // 2) Add Portal + Diff columns after the last header column.
  const headerRow = ws.getRow(info.headerRow);
  let lastCol = 0;
  headerRow.eachCell({ includeEmpty: false }, (cell, c) => { if (c > lastCol) lastCol = c; });
  const portalCol = lastCol + 1;
  const diffCol = lastCol + 2;

  const hStyle = headerRow.getCell(lastCol);
  for (const [c, title] of [[portalCol, "Portal"], [diffCol, "Diff"]]) {
    const cell = headerRow.getCell(c);
    cell.value = title;
    cell.style = JSON.parse(JSON.stringify(hStyle.style || {}));
    if (!cell.font || !cell.font.bold) cell.font = { ...(cell.font || {}), bold: true };
    ws.getColumn(c).width = 12;
  }
  if (headerRow.commit) headerRow.commit();

  const idL = columnNumberToLetter(idCol);
  const attL = columnNumberToLetter(attCol);
  const portalL = columnNumberToLetter(portalCol);
  let filled = 0;
  let notFound = 0;
  let mismatched = 0;

  for (let r = info.headerRow + 1; r <= ws.rowCount; r++) {
    const row = ws.getRow(r);
    const sid = cellText(row.getCell(idCol));
    if (!sid) continue;
    const portal = counts.get(sid.toLowerCase()) || 0;
    const cls = cellNumber(row.getCell(attCol));

    const pc = row.getCell(portalCol);
    pc.value = { formula: `COUNTIF(${attIdRange},${idL}${r})`, result: portal };
    const dc = row.getCell(diffCol);
    dc.value = { formula: `${attL}${r}-${portalL}${r}`, result: cls - portal };

    const ref = row.getCell(attCol);
    for (const c of [pc, dc]) {
      if (ref.style) c.style = JSON.parse(JSON.stringify(ref.style));
      c.numFmt = "0";
    }
    filled++;
    if (!portal) notFound++;
    if (cls - portal !== 0) mismatched++;
    if (row.commit) row.commit();
  }
  if (!filled) throw httpError(422, "No student rows were found below the header in the SAR file.");

  const now = currentMonthYear();
  const fileName = `SAR_${now.monthName}_${now.year}.xlsx`;
  const out = await wb.xlsx.writeBuffer();
  return {
    buffer: Buffer.from(out),
    fileName,
    stats: { students: filled, attendanceRows: attRows.length, notInPortal: notFound, withDifference: mismatched },
  };
}
