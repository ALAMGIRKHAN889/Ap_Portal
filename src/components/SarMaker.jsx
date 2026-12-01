"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { api, apiJson, downloadBlob } from "@/lib/client";

const okExt = (f) => /\.(xlsx|xls|xlsm)$/i.test(f.name);
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export default function SarMaker() {
  const sarRef = useRef(null);
  const attRef = useRef(null);
  const [sarFile, setSarFile] = useState(null);
  const [attFile, setAttFile] = useState(null);
  const [drag, setDrag] = useState("");
  const [columns, setColumns] = useState(null); // { list, idCol, attCol }
  const [idCol, setIdCol] = useState("");
  const [attCol, setAttCol] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null);
  const [out, setOut] = useState(null); // { blob, name, stats }

  const now = new Date();
  const nameHint = `SAR_${MONTHS[now.getMonth()]}_${now.getFullYear()}.xlsx`;

  const pickSar = async (f) => {
    setColumns(null); setOut(null); setStatus(null);
    if (!f) return;
    if (!okExt(f)) return setStatus({ type: "error", msg: "Only .xlsx, .xls and .xlsm files are allowed." });
    setSarFile(f);
    const form = new FormData();
    form.append("sarFile", f);
    try {
      const data = await apiJson("/api/sar/inspect", { method: "POST", form });
      setColumns(data.columns);
      setIdCol(data.studentIdCol ? String(data.studentIdCol) : "");
      setAttCol(data.classAttendanceCol ? String(data.classAttendanceCol) : "");
      if (!data.studentIdCol || !data.classAttendanceCol) {
        setStatus({ type: "error", msg: "Please select the Student Id and Class Attendance columns." });
      }
    } catch (err) {
      setSarFile(null);
      setStatus({ type: "error", msg: err.message });
    }
  };

  const pickAtt = (f) => {
    if (!f) return;
    if (!okExt(f)) return setStatus({ type: "error", msg: "Only .xlsx, .xls and .xlsm files are allowed." });
    setAttFile(f); setOut(null); setStatus(null);
  };

  const dropHandlers = (slot, handler) => ({
    onDragOver: (e) => { e.preventDefault(); setDrag(slot); },
    onDragLeave: () => setDrag(""),
    onDrop: (e) => { e.preventDefault(); setDrag(""); handler(e.dataTransfer.files[0]); },
  });

  const ready = sarFile && attFile && columns && idCol && attCol;

  const generate = async () => {
    const form = new FormData();
    form.append("sarFile", sarFile);
    form.append("attendanceFile", attFile);
    form.append("studentIdCol", idCol);
    form.append("classAttendanceCol", attCol);
    setBusy(true); setOut(null); setStatus(null);
    try {
      const res = await api("/api/sar/generate", { method: "POST", form });
      if (!res.ok) {
        let d = {};
        try { d = await res.json(); } catch { /* ignore */ }
        if (res.status === 401) { window.location.href = "/login"; return; }
        setStatus({ type: "error", msg: d.message || "SAR generation failed.", goCleaner: d.goCleaner });
        return;
      }
      const blob = await res.blob();
      const name = res.headers.get("X-SAR-File-Name") || nameHint;
      let stats = null;
      try { stats = JSON.parse(res.headers.get("X-SAR-Stats")); } catch { /* ignore */ }
      setOut({ blob, name, stats });
      setStatus({ type: "success", msg: `Done! ${name} is ready to download.` });
    } catch (err) {
      setStatus({ type: "error", msg: err.message || "Something went wrong." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-title">
        <h1>SAR Making</h1>
        <p>Upload your SAR file and the processed attendance file. The SAR gets two new columns: <b>Portal</b> and <b>Diff</b>.</p>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="section-title">Upload the 2 Excel files</div>
          <div className="section-desc">Supported: .xlsx, .xls, .xlsm</div>

          <div className="slot-label"><span className="num">1</span> SAR file</div>
          <label className={`dropzone ${drag === "sar" ? "drag" : ""}`} {...dropHandlers("sar", pickSar)}>
            <div className="drop-text">{sarFile ? `📄 ${sarFile.name}` : "Drop SAR file here or browse"}</div>
            <input ref={sarRef} type="file" accept=".xlsx,.xls,.xlsm" onChange={(e) => pickSar(e.target.files[0])} />
          </label>

          <div className={`cols ${columns ? "show" : ""}`}>
            <label className="field">Student Id column
              <select value={idCol} onChange={(e) => setIdCol(e.target.value)}>
                <option value="">-- select --</option>
                {columns?.map((c) => <option key={c.index} value={c.index}>{c.letter} - {c.name}</option>)}
              </select>
            </label>
            <label className="field">Class Attendance column
              <select value={attCol} onChange={(e) => setAttCol(e.target.value)}>
                <option value="">-- select --</option>
                {columns?.map((c) => <option key={c.index} value={c.index}>{c.letter} - {c.name}</option>)}
              </select>
            </label>
          </div>

          <div className="slot-label"><span className="num">2</span> Processed attendance file</div>
          <label className={`dropzone ${drag === "att" ? "drag" : ""}`} {...dropHandlers("att", pickAtt)}>
            <div className="drop-text">{attFile ? `📄 ${attFile.name}` : "Drop processed attendance file here or browse"}</div>
            <input ref={attRef} type="file" accept=".xlsx,.xls,.xlsm" onChange={(e) => pickAtt(e.target.files[0])} />
          </label>
          <div className="notice">
            The attendance file must be the <b>processed</b> one. Don’t have it? Clean your raw report on the{" "}
            <Link href="/attendance"><b>Attendance Cleaning</b></Link> page first, download <b>_processed.xlsx</b>, then upload it here.
          </div>

          <button className="btn green block" onClick={generate} disabled={!ready || busy}>{busy ? "⏳ Generating…" : "► Generate SAR"}</button>
          {status && (
            <div className={`status show ${status.type}`} role="status">
              {status.msg} {status.goCleaner && <Link href="/attendance">Go to Attendance Cleaning →</Link>}
            </div>
          )}
        </div>

        <div className="card">
          <div className="section-title">What the tool adds</div>
          <div className="section-desc">Your SAR file stays as it is; the tool appends:</div>
          <div className="steps-list">
            <div className="step-item"><span className="num">P</span><span><b>Portal</b> — days attendance is marked on the portal (<code>COUNTIF</code> of the Student Id).</span></div>
            <div className="step-item"><span className="num">D</span><span><b>Diff</b> — Class Attendance − Portal. Anything other than 0 means the portal is behind (or ahead of) class.</span></div>
            <div className="step-item"><span className="num">A</span><span>The processed attendance is copied into an <b>Attendance</b> sheet inside the SAR workbook, so formulas stay live in Excel.</span></div>
          </div>

          {out?.stats && (
            <div className="stats">
              <div className="stat"><b>{out.stats.students}</b><span>Students</span></div>
              <div className={`stat ${out.stats.withDifference ? "warn" : ""}`}><b>{out.stats.withDifference}</b><span>With difference</span></div>
              <div className={`stat ${out.stats.notInPortal ? "warn" : ""}`}><b>{out.stats.notInPortal}</b><span>Not on portal</span></div>
            </div>
          )}

          <div className="row-actions" style={{ marginTop: 16 }}>
            <button className="btn" disabled={!out} onClick={() => downloadBlob(out.blob, out.name)}>⬇ Download SAR</button>
          </div>
          <div className="note">File name: <b>{out ? out.name : nameHint}</b> (current month &amp; year)</div>
        </div>
      </div>
    </>
  );
}
