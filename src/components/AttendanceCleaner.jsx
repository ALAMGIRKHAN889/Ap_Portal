"use client";

import { useRef, useState } from "react";
import { apiJson, base64ToBlob, downloadBlob } from "@/lib/client";

const STEPS = [
  "Unprotect Worksheet",
  "Remove Columns C–I",
  "Remove Columns H–K",
  "Trim Extra Columns (K+)",
  "Unmerge Columns D & E",
  "Remove E & Auto-fit D",
  "Retain Final Layout (Employee Name kept, Sr No. removed)",
  "Remove Duplicates (Id + Name + Date + Batch)",
];

const okExt = (f) => /\.(xlsx|xls|xlsm)$/i.test(f.name);

export default function AttendanceCleaner() {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null);
  const [result, setResult] = useState(null);

  const pick = (f) => {
    if (!f) return;
    if (!okExt(f)) return setStatus({ type: "error", msg: "Only .xlsx, .xls and .xlsm files are allowed." });
    setFile(f);
    setResult(null);
    setStatus(null);
  };

  const clearFile = () => {
    setFile(null);
    setResult(null);
    setStatus(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const runProcess = async () => {
    if (!file) return setStatus({ type: "error", msg: "Please choose an Excel file first." });
    const form = new FormData();
    form.append("excelFile", file);
    setBusy(true);
    setStatus({ type: "success", msg: "Processing your Excel file…" });
    try {
      const data = await apiJson("/api/attendance/process", { method: "POST", form });
      setResult(data);
      setStatus({ type: "success", msg: "Done! Your file is ready to download." });
    } catch (err) {
      setResult(null);
      setStatus({ type: "error", msg: err.message });
    } finally {
      setBusy(false);
    }
  };

  const download = () => downloadBlob(base64ToBlob(result.fileBase64), result.fileName);
  const stats = result?.stats;

  return (
    <>
      <div className="page-title">
        <h1>Attendance Report Cleaning</h1>
        <p>Upload the raw attendance report. The file is processed on the server and duplicate rows are removed using Student Id, Student Name, Attendance Date and Batch Details.</p>
      </div>

      <div className="grid-2">
        <div>
          <div className="card">
            <div className="section-title">📤 Upload your Excel file</div>
            <div className="section-desc">Supported: .xlsx, .xls, .xlsm</div>

            <label
              className={`dropzone ${drag ? "drag" : ""}`}
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); }}
            >
              <div className="drop-icon">☁️</div>
              <div className="drop-text">{file ? `📄 ${file.name}` : "Drop your Excel file here or browse"}</div>
              <div className="drop-hint">Max size: 15 MB</div>
              <input ref={inputRef} type="file" accept=".xlsx,.xls,.xlsm" onChange={(e) => pick(e.target.files[0])} />
            </label>

            <div className="row-actions">
              <button className="btn green" onClick={runProcess} disabled={busy || !file}>{busy ? "⏳ Processing…" : "► Process Excel File"}</button>
              {file && <button className="btn ghost" onClick={clearFile} disabled={busy}>Remove file</button>}
            </div>
            {status && <div className={`status show ${status.type}`} role="status">{status.msg}</div>}
          </div>

          <div className="card">
            <div className="section-title">⚙️ Processing steps</div>
            <div className="section-desc">Automated rules executed on the file:</div>
            <div className="steps-list">
              {STEPS.map((s, i) => (
                <div key={s} className={`step-item ${result ? "done" : ""} ${i === STEPS.length - 1 ? "highlight" : ""}`}>
                  <span className="num">{i + 1}</span> {s}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="section-title">👁️ Processed file preview</div>
          <div className="section-desc">First rows of the cleaned file.</div>

          {!result ? (
            <div className="empty-state">
              <div style={{ fontSize: 30 }}>📊</div>
              <b>No output yet</b>
              Upload a file and click “Process Excel File”.
            </div>
          ) : (
            <>
              <div className="stats">
                <div className="stat"><b>{stats.rowsAfter}</b><span>Rows kept</span></div>
                <div className={`stat ${stats.duplicatesRemoved ? "warn" : ""}`}><b>{stats.duplicatesRemoved}</b><span>Duplicates removed</span></div>
                <div className="stat"><b>{stats.rowsBefore}</b><span>Rows before</span></div>
              </div>

              {!stats.requiredColumnsFound && (
                <div className="status show error">
                  The 7 required columns were not all found, so the final layout was not rebuilt. Please check the raw file.
                </div>
              )}

              <div className="table-wrap">
                <table>
                  <thead><tr>{result.preview.columns.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
                  <tbody>
                    {result.preview.rows.map((r, i) => (
                      <tr key={i}>{r.map((v, j) => <td key={j}>{v}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="note">
                Showing {result.preview.rows.length} of {result.preview.totalRows} rows.{" "}
                {stats.dedupeColumns
                  ? <>Duplicates were detected using: <b>{stats.dedupeColumns.join(" + ")}</b>.</>
                  : <>Column headers were not recognised, so duplicates were detected on the whole row.</>}
              </div>

              <div className="row-actions" style={{ marginTop: 16 }}>
                <button className="btn" onClick={download}>📥 Download processed file</button>
              </div>
              <div className="note">Downloaded as <b>{result.fileName}</b></div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
