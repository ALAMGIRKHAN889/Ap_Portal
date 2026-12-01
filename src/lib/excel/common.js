export const requiredHeaders = [
  "Sr No.",
  "Student Id",
  "Student Name",
  "Attendance Date",
  "Batch Details",
  "Module Name",
  "Session Name",
];

export function normalizeHeader(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export function columnNumberToLetter(n) {
  let s = "";
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

export function httpError(status, message, extra) {
  const e = new Error(message);
  e.status = status;
  e.extra = extra || {};
  return e;
}

export function maxUploadBytes() {
  return (Number(process.env.MAX_UPLOAD_MB) || 15) * 1024 * 1024;
}

// Returns an error message, or "" when the uploaded value is an acceptable Excel file.
export function checkExcelFile(file, label = "Excel file") {
  if (!file || typeof file !== "object" || typeof file.arrayBuffer !== "function") {
    return `Please upload the ${label}.`;
  }
  if (!/\.(xlsx|xls|xlsm)$/i.test(file.name || "")) {
    return "Only .xlsx, .xls and .xlsm files are allowed.";
  }
  if (file.size > maxUploadBytes()) {
    return `File is too large. Maximum size is ${Math.round(maxUploadBytes() / 1024 / 1024)} MB.`;
  }
  return "";
}
