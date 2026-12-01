"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiJson, formatDate } from "@/lib/client";

export default function ProfileForm({ initial }) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: initial.name,
    username: initial.username,
    email: initial.email,
    phone: initial.phone,
  });
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      const { user } = await apiJson("/api/profile", { method: "PATCH", body: form });
      setForm({ name: user.name, username: user.username, email: user.email, phone: user.phone });
      setStatus({ type: "success", msg: "Profile updated." });
      router.refresh();
    } catch (err) {
      setStatus({ type: "error", msg: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-title">
        <h1>Profile</h1>
        <p>Update your own details. Your password can only be changed by the admin.</p>
      </div>

      <form className="card" onSubmit={save} style={{ maxWidth: 640 }}>
        <div className="profile-head">
          <div className="avatar big">{form.name.charAt(0).toUpperCase() || "?"}</div>
          <div>
            <h2>{initial.name}</h2>
            <p>{initial.role === "admin" ? "Administrator" : "Portal user"} · Last login: {formatDate(initial.lastLoginAt)}</p>
          </div>
        </div>

        <div className="form-grid">
          <label className="field">Full name<input value={form.name} onChange={set("name")} maxLength={80} required /></label>
          <label className="field">Username<input value={form.username} onChange={set("username")} autoCapitalize="none" maxLength={30} required /></label>
          <label className="field">Email<input type="email" value={form.email} onChange={set("email")} placeholder="optional" /></label>
          <label className="field">Phone<input value={form.phone} onChange={set("phone")} placeholder="optional" /></label>
          <label className="field">Password<input value="••••••••" disabled /><small>Ask the admin to reset it.</small></label>
        </div>

        <button className="btn" type="submit" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
        {status && <div className={`status show ${status.type}`} role="status">{status.msg}</div>}
      </form>
    </>
  );
}
