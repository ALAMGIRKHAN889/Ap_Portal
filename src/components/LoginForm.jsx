"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Logo from "./Logo";
import { apiJson } from "@/lib/client";

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "AK × Aptech Portal";

export default function LoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await apiJson("/api/auth/login", { method: "POST", body: { username, password }, noRedirect: true });
      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={submit}>
        <Logo size={56} />
        <h1>{APP_NAME}</h1>
        <p>Log in to continue.</p>
        <label className="field">
          Username
          <input autoFocus autoComplete="username" autoCapitalize="none" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="username" />
        </label>
        <label className="field">
          Password
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
        </label>
        {error && <span className="login-error" role="alert">{error}</span>}
        <button className="btn block" type="submit" disabled={busy || !username || !password}>
          {busy ? "Logging in…" : "Log in →"}
        </button>
        <small className="credit">Accounts are created by the admin. Made by AK</small>
      </form>
    </div>
  );
}
