"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Logo from "./Logo";
import Icon from "./Icon";
import { apiJson } from "@/lib/client";

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "AK × Aptech Portal";

// Decorative campus tower (pure SVG, no external image needed)
function Tower() {
  const rows = Array.from({ length: 11 }, (_, r) => r);
  const cols = Array.from({ length: 5 }, (_, c) => c);
  return (
    <svg className="lg-tower" viewBox="0 0 320 420" aria-hidden="true">
      <defs>
        <linearGradient id="tw-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2a5fd0" />
          <stop offset="1" stopColor="#0b2a7a" />
        </linearGradient>
        <linearGradient id="tw-glass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#bfe0ff" stopOpacity=".95" />
          <stop offset="1" stopColor="#5b9cff" stopOpacity=".55" />
        </linearGradient>
      </defs>
      <polygon points="60,40 200,0 200,420 60,420" fill="url(#tw-body)" />
      <polygon points="200,0 300,60 300,420 200,420" fill="#0a225f" />
      {rows.map((r) => cols.map((c) => (
        <rect key={`a${r}-${c}`} x={72 + c * 25} y={58 + r * 32} width="16" height="20" rx="2" fill="url(#tw-glass)" opacity={(r + c) % 4 === 0 ? 0.35 : 0.9} />
      )))}
      {rows.map((r) => [0, 1, 2, 3].map((c) => (
        <rect key={`b${r}-${c}`} x={212 + c * 22} y={78 + r * 31} width="13" height="19" rx="2" fill="#7fb4ff" opacity={(r * 3 + c) % 5 === 0 ? 0.25 : 0.55} />
      )))}
      <rect x="40" y="396" width="260" height="24" rx="4" fill="#06173f" />
    </svg>
  );
}

export default function LoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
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
    <div className="lg-page">
      <span className="lg-swoosh lg-swoosh-1" aria-hidden="true" />
      <span className="lg-swoosh lg-swoosh-2" aria-hidden="true" />

      <div className="lg-shell">
        <section className="lg-hero">
          <div className="lg-brand">
            <Logo size={52} />
            <div>
              <b>AK × Aptech</b>
              <small>Learn <i>•</i> Grow <i>•</i> Excel</small>
            </div>
          </div>
          <h1 className="lg-title">Welcome <span>Back!</span></h1>
          <p className="lg-sub">Login to your {APP_NAME}</p>
          <Tower />
        </section>

        <form className="lg-card" onSubmit={submit}>
          <div className="lg-avatar"><Icon name="user" /></div>
          <h2>Login</h2>
          <p className="lg-hint">Enter your username and password to continue</p>

          <label className="lg-field">
            <span className="lg-ico"><Icon name="user" /></span>
            <input autoFocus autoComplete="username" autoCapitalize="none" spellCheck="false" aria-label="Username"
              value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Enter Your Username" />
          </label>

          <label className="lg-field">
            <span className="lg-ico"><Icon name="lock" /></span>
            <input type={show ? "text" : "password"} autoComplete="current-password" aria-label="Password"
              value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter Your Password" />
            <button type="button" className="lg-eye" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"}>
              <Icon name={show ? "eye" : "eyeoff"} />
            </button>
          </label>

          {error && <span className="login-error" role="alert">{error}</span>}

          <button className="lg-btn" type="submit" disabled={busy || !username || !password}>
            <Icon name="login" /> {busy ? "Logging in…" : "Log In"}
          </button>

          <p className="lg-note">Accounts are created by the admin.</p>
        </form>

        <footer className="lg-foot">
          <span className="lg-cap"><Icon name="cap" /></span>
          <span>Build Skills.<br />Build Your Career.</span>
          <span className="lg-credit">Made by <b>AK</b></span>
        </footer>
      </div>
    </div>
  );
}
