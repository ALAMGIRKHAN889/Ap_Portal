import * as XLSX from "xlsx";
import { requiredHeaders, normalizeHeader } from "./common";

/* ------------------------------------------------------------------ *
 *  Attendance report cleaning (runs on the server only)
 *
 *  1. Unprotect worksheet
 *  2. Remove columns C-I
 *  3. Remove columns H-K
 *  4. Trim extra columns (K onwards)
 *  5. Unmerge columns D & E
 *  6. Remove E and resize D
 *  7. Retain final layout (rebuild the 7 required columns)
 *  8. Remove duplicate rows (Student Id + Student Name + Attendance Date + Batch Details) + re-number Sr No.
 * ------------------------------------------------------------------ */

function deleteColumns(ws, startIndex, count) {
  const range = XLSX.utils.decode_range(ws["!ref"] || "A1:A1");
  if (startIndex > range.e.c) return;

  const actualCount = Math.min(count, range.e.c - startIndex + 1);

  for (let r = range.s.r; r <= range.e.r; r++) {
    for (let c = startIndex; c <= range.e.c - actualCount; c++) {
      const from = XLSX.utils.encode_cell({ r, c: c + actualCount });
      const to = XLSX.utils.encode_cell({ r, c });
      if (ws[from]) ws[to] = ws[from];
      else delete ws[to];
    }
    for (let c = range.e.c - actualCount + 1; c <= range.e.c; c++) {
      delete ws[XLSX.utils.encode_cell({ r, c })];
    }
  }

  range.e.c -= actualCount;
  ws["!ref"] = XLSX.utils.encode_range(range);
}

function deleteColumnsFrom(ws, startIndex) {
  const range = XLSX.utils.decode_range(ws["!ref"] || "A1:A1");
  if (startIndex > range.e.c) return;

  for (let r = range.s.r; r <= range.e.r; r++) {
    for (let c = startIndex; c <= range.e.c; c++) {
      delete ws[XLSX.utils.encode_cell({ r, c })];
    }
  }

  range.e.c = startIndex - 1;
  ws["!ref"] = XLSX.utils.encode_range(range);
}

function unmergeDE(ws) {
  if (!Array.isArray(ws["!merges"])) return;
  // Remove merges that involve D or E.
  ws["!merges"] = ws["!merges"].filter((merge) => !(merge.s.c <= 4 && merge.e.c >= 3));
}

function removeColumnEAndResizeD(ws) {
  deleteColumns(ws, 4, 1);
  ws["!cols"] = ws["!cols"] || [];
  ws["!cols"][3] = { ...(ws["!cols"][3] || {}), wch: 18 };
}

/* ---------- header detection ---------- */

// "Student Id" is also found under its other common names (enrolment id).
const HEADER_ALIASES = {
  "Student Id": [
    "student id", "studentid", "enrolment id", "enrollment id", "enrolment no", "enrollment no",
    "enrolment no.", "enrollment no.", "enrolment number", "enrollment number",
  ],
};

function columnIndex(row, header) {
  const wanted = [normalizeHeader(header), ...(HEADER_ALIASES[header] || []).map(normalizeHeader)];
  for (const w of wanted) {
    const i = row.indexOf(w);
    if (i !== -1) return i;
  }
  return -1;
}

export function findHeaderRowAndColumns(ws) {
  const data = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "", raw: false });

  for (let r = 0; r < Math.min(data.length, 30); r++) {
    const row = data[r].map(normalizeHeader);
    const found = {};

    for (const header of requiredHeaders) {
      const index = columnIndex(row, header);
      if (index !== -1) found[header] = index;
    }

    if (Object.keys(found).length >= 5) return { rowIndex: r, columns: found, data };
  }
  return null;
}

// The Employee Name column is kept (it is useful for filtering). It is read from the ORIGINAL sheet
// before any column is deleted, then appended as the last column of the cleaned file.
const FACULTY_ALIASES = ["employee name", "employee", "employee names", "emp name", "faculty name", "faculty", "faculty names", "faculty/trainer", "trainer name", "trainer", "teacher name", "teacher", "instructor name", "instructor"];

function captureFaculty(ws) {
  const data = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "", raw: false });
  for (let r = 0; r < Math.min(data.length, 30); r++) {
    const row = data[r].map(normalizeHeader);
    const col = row.findIndex((v) => FACULTY_ALIASES.includes(v));
    if (col !== -1) {
      const label = String(data[r][col]).trim() || "Employee Name";
      return { label, byRow: data.map((cells) => (cells[col] ?? "")) };
    }
  }
  return null;
}

function rebuildRequiredColumns(ws, faculty) {
  const result = findHeaderRowAndColumns(ws);
  if (!result) return false;

  const { rowIndex, columns, data } = result;
  if (Object.keys(columns).length !== requiredHeaders.length) return false;

  // Sr No. is only used to recognise the header row; it is not part of the output.
  const outHeaders = requiredHeaders.filter((h) => h !== "Sr No.");
  const output = [faculty ? [...outHeaders, faculty.label] : outHeaders];
  for (let r = rowIndex + 1; r < data.length; r++) {
    const sourceRow = data[r];
    const newRow = outHeaders.map((header) => sourceRow[columns[header]] ?? "");
    if (newRow.some((v) => String(v).trim() !== "")) {
      if (faculty) newRow.push(faculty.byRow[r] ?? "");
      output.push(newRow);
    }
  }

  const newWs = XLSX.utils.aoa_to_sheet(output);
  newWs["!cols"] = [{ wch: 16 }, { wch: 25 }, { wch: 18 }, { wch: 22 }, { wch: 22 }, { wch: 25 }, { wch: 24 }];

  Object.keys(ws).forEach((key) => delete ws[key]);
  Object.assign(ws, newWs);
  return true;
}

/* ---------- duplicate removal ---------- */

// Duplicates are judged on exactly these columns (a stale DEDUPE_KEY_COLUMNS in .env is ignored).
const DEDUPE_COLUMNS = ["Student Id", "Student Name", "Attendance Date", "Batch Details"];

export function dedupeKeyHeaders() {
  return DEDUPE_COLUMNS;
}

// Removes rows whose key columns repeat (first row is kept). Sr No. is never part of the
// comparison and is re-numbered afterwards. Title rows, the header and blank rows are untouched.
export function removeDuplicateRows(ws, keyHeaders) {
  const range = XLSX.utils.decode_range(ws["!ref"] || "A1:A1");
  const header = findHeaderRowAndColumns(ws);

  const firstDataRow = header ? header.rowIndex + 1 : range.s.r + 1;
  const srCol = header && header.columns["Sr No."] !== undefined ? header.columns["Sr No."] : -1;

  let keyCols;
  let mode;
  if (header && keyHeaders.every((h) => header.columns[h] !== undefined)) {
    keyCols = keyHeaders.map((h) => header.columns[h]);
    mode = "key-columns";
  } else {
    // Header not recognised: compare every column except the first (usually the serial number).
    keyCols = [];
    for (let c = range.s.c + 1; c <= range.e.c; c++) keyCols.push(c);
    mode = "all-columns";
  }

  const cellValue = (r, c) => {
    const cell = ws[XLSX.utils.encode_cell({ r, c })];
    if (!cell) return "";
    return String(cell.w !== undefined ? cell.w : cell.v ?? "").trim().toLowerCase();
  };

  const seen = new Set();
  const keepRows = [];
  let considered = 0;

  for (let r = firstDataRow; r <= range.e.r; r++) {
    const values = keyCols.map((c) => cellValue(r, c));

    if (values.every((v) => v === "")) {
      keepRows.push(r); // blank row: leave as it is
      continue;
    }
    considered++;

    const key = JSON.stringify(values);
    if (seen.has(key)) continue; // duplicate -> drop
    seen.add(key);
    keepRows.push(r);
  }

  const totalRows = Math.max(0, range.e.r - firstDataRow + 1);
  const removed = totalRows - keepRows.length;
  const stats = { removed, rowsBefore: considered, rowsAfter: considered - removed, mode, keyColumns: mode === "key-columns" ? keyHeaders : null };
  if (removed === 0) return stats;

  // Move the kept rows up to close the gaps.
  ws["!rows"] = ws["!rows"] || [];
  keepRows.forEach((srcRow, i) => {
    const destRow = firstDataRow + i;
    if (destRow === srcRow) return;
    for (let c = range.s.c; c <= range.e.c; c++) {
      const from = XLSX.utils.encode_cell({ r: srcRow, c });
      const to = XLSX.utils.encode_cell({ r: destRow, c });
      if (ws[from]) ws[to] = ws[from];
      else delete ws[to];
    }
    ws["!rows"][destRow] = ws["!rows"][srcRow];
  });

  const lastKept = firstDataRow + keepRows.length - 1;
  for (let r = lastKept + 1; r <= range.e.r; r++) {
    for (let c = range.s.c; c <= range.e.c; c++) delete ws[XLSX.utils.encode_cell({ r, c })];
    delete ws["!rows"][r];
  }

  // Re-number Sr No. (only when that column was recognised by its header).
  if (srCol !== -1) {
    let serial = 1;
    for (let r = firstDataRow; r <= lastKept; r++) {
      const addr = XLSX.utils.encode_cell({ r, c: srCol });
      const cell = ws[addr];
      if (cell && String(cell.v ?? "").trim() !== "") {
        ws[addr] = { t: "n", v: serial, w: String(serial) };
        serial++;
      }
    }
  }

  range.e.r = Math.max(lastKept, firstDataRow - 1);
  ws["!ref"] = XLSX.utils.encode_range(range);
  return stats;
}

/* ---------- main entry ---------- */

function buildPreview(ws, limit = 10) {
  const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "", raw: false });
  return {
    columns: (rows[0] || []).map(String),
    rows: rows.slice(1, limit + 1).map((r) => r.map(String)),
    totalRows: Math.max(0, rows.length - 1),
  };
}

export function processWorkbook(buffer) {
  const workbook = XLSX.read(buffer, { type: "buffer", cellDates: true });

  if (!workbook.SheetNames.length) {
    throw new Error("The Excel file does not contain a worksheet.");
  }

  const ws = workbook.Sheets[workbook.SheetNames[0]];

  const faculty = captureFaculty(ws); // keep faculty names for easy filtering
  delete ws["!protect"]; // 1. unprotect
  deleteColumns(ws, 2, 7); // 2. delete C-I
  deleteColumns(ws, 7, 4); // 3. delete H-K (after step 2)
  deleteColumnsFrom(ws, 10); // 4. delete K onwards
  unmergeDE(ws); // 5. unmerge D & E
  removeColumnEAndResizeD(ws); // 6. delete E, resize D
  const requiredColumnsFound = rebuildRequiredColumns(ws, faculty); // 7. final layout
  const dedupe = removeDuplicateRows(ws, dedupeKeyHeaders()); // 8. remove duplicates

  const preview = buildPreview(ws);
  const out = XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });

  return {
    buffer: Buffer.from(out),
    preview,
    stats: {
      requiredColumnsFound,
      facultyKept: Boolean(faculty) && requiredColumnsFound,
      rowsBefore: dedupe.rowsBefore,
      rowsAfter: dedupe.rowsAfter,
      duplicatesRemoved: dedupe.removed,
      dedupeMode: dedupe.mode,
      dedupeColumns: dedupe.keyColumns,
    },
  };
}
