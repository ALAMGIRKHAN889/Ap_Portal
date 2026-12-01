"use client";

import { useCallback, useEffect, useState } from "react";
import { apiJson, formatDate } from "@/lib/client";

const EMPTY = { name: "", username: "", password: "", role: "user" };

export default function UsersAdmin({ meId }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY);
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [resetFor, setResetFor] = useState(null); // user being given a new password
  const [newPassword, setNewPassword] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await apiJson("/api/users");
      setUsers(data.users);
    } catch (err) {
      setStatus({ type: "error", msg: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const createUser = async (e) => {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      const { user } = await apiJson("/api/users", { method: "POST", body: form });
      setUsers((list) => [user, ...list]);
      setForm(EMPTY);
      setStatus({ type: "success", msg: `Account created for ${user.name} (${user.username}).` });
    } catch (err) {
      setStatus({ type: "error", msg: err.message });
    } finally {
      setBusy(false);
    }
  };

  const patch = async (id, body, okMsg) => {
    setStatus(null);
    try {
      const { user } = await apiJson(`/api/users/${id}`, { method: "PATCH", body });
      setUsers((list) => list.map((u) => (u.id === id ? user : u)));
      if (okMsg) setStatus({ type: "success", msg: okMsg });
      return true;
    } catch (err) {
      setStatus({ type: "error", msg: err.message });
      return false;
    }
  };

  const toggleActive = (u) =>
    patch(u.id, { isActive: !u.isActive }, `${u.name} is now ${u.isActive ? "deactivated" : "active"}.`);

  const submitReset = async (e) => {
    e.preventDefault();
    const ok = await patch(resetFor.id, { password: newPassword }, `Password updated for ${resetFor.name}.`);
    if (ok) { setResetFor(null); setNewPassword(""); }
  };

  return (
    <>
      <div className="page-title">
        <h1>Users<span className="count">{users.length}</span></h1>
        <p>Create accounts, see when each user last logged in, and deactivate users who should no longer have access.</p>
      </div>

      <form className="card" onSubmit={createUser}>
        <div className="section-title">Create user account</div>
        <div className="section-desc">The user can log in with this username and password right away.</div>
        <div className="form-grid">
          <label className="field">Full name<input value={form.name} onChange={set("name")} required maxLength={80} /></label>
          <label className="field">Username<input value={form.username} onChange={set("username")} autoCapitalize="none" required maxLength={30} placeholder="e.g. ali.raza" /></label>
          <label className="field">Password<input type="text" value={form.password} onChange={set("password")} required minLength={6} placeholder="min 6 characters" autoComplete="off" /></label>
          <label className="field">Role
            <select value={form.role} onChange={set("role")}>
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>
          </label>
        </div>
        <button className="btn" type="submit" disabled={busy}>{busy ? "Creating…" : "+ Create account"}</button>
      </form>

      {status && <div className={`status show ${status.type}`} role="status">{status.msg}</div>}

      <div className="card">
        <div className="section-title">All users</div>
        <div className="section-desc">Last login shows the most recent successful login.</div>
        {loading ? (
          <div className="empty-state">Loading…</div>
        ) : (
          <div className="table-wrap users-wrap">
            <table className="users-table">
              <thead>
                <tr><th>User</th><th>Role</th><th>Status</th><th>Last login</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td data-label="User" className="user-name"><div><b>{u.name}</b><small>@{u.username}</small></div></td>
                    <td data-label="Role"><span className={`badge ${u.role}`}>{u.role}</span></td>
                    <td data-label="Status"><span className={`badge ${u.isActive ? "active" : "off"}`}>{u.isActive ? "Active" : "Deactivated"}</span></td>
                    <td data-label="Last login">{formatDate(u.lastLoginAt)}</td>
                    <td data-label="Actions">
                      <div className="row-actions">
                        <button className="btn small ghost" onClick={() => { setResetFor(u); setNewPassword(""); }}>Reset password</button>
                        {u.id !== meId && (
                          <button className={`btn small ${u.isActive ? "danger" : "green"}`} onClick={() => toggleActive(u)}>
                            {u.isActive ? "Deactivate" : "Activate"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {resetFor && (
        <div className="overlay" onClick={() => setResetFor(null)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={submitReset}>
            <h3>Reset password</h3>
            <p>Set a new password for <b>{resetFor.name}</b> (@{resetFor.username}).</p>
            <label className="field">New password
              <input autoFocus type="text" autoComplete="off" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} minLength={6} required placeholder="min 6 characters" />
            </label>
            <div className="modal-actions">
              <button type="button" className="btn ghost" onClick={() => setResetFor(null)}>Cancel</button>
              <button type="submit" className="btn">Save password</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
