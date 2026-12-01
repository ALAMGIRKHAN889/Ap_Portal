"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Logo from "./Logo";
import Icon from "./Icon";
import { api } from "@/lib/client";

const PORTFOLIO = process.env.NEXT_PUBLIC_PORTFOLIO_URL || "https://portfolio-web-psi-rosy.vercel.app/";
const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "AK × Aptech Portal";

export default function Shell({ user, children }) {
  const pathname = usePathname();
  const router = useRouter();

  const items = [
    { href: "/dashboard", label: "Dashboard", icon: "home" },
    { href: "/attendance", label: "Attendance", icon: "file" },
    { href: "/sar", label: "SAR", icon: "chart" },
    ...(user.role === "admin" ? [{ href: "/users", label: "Users", icon: "users" }] : []),
    { href: "/profile", label: "Profile", icon: "user" },
  ];

  const logout = async () => {
    try {
      await api("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  };

  return (
    <div className="portal">
      {/* Sidebar on laptop/tablet, bottom tab bar on phones (same element, CSS switches it) */}
      <aside className="sidebar">
        <div className="logo">
          <Logo size={42} />
          <div className="logo-text">
            <b>AK × Aptech</b>
            <small>Learn • Grow • Excel</small>
          </div>
        </div>
        <nav className="menu">
          {items.map((m) => {
            const active = pathname === m.href || pathname.startsWith(m.href + "/");
            return (
              <Link key={m.href} href={m.href} className={`menu-item ${active ? "active" : ""}`} aria-current={active ? "page" : undefined}>
                <span className="menu-icon"><Icon name={m.icon} /></span>
                <span className="menu-text">{m.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="side-card">
          <span className="side-cap"><Icon name="cap" /></span>
          <b>Learn<br />Grow<br />Excel</b>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <span className="top-title">{APP_NAME}</span>
          <span className="made-by">Made by <b>AK</b></span>
          <a className="portfolio-btn" href={PORTFOLIO} target="_blank" rel="noopener noreferrer">Visit Portfolio ↗</a>
          <div className="profile">
            <div className="avatar">{user.name.charAt(0).toUpperCase()}</div>
            <span className="profile-name">{user.name}</span>
            <button className="logout" onClick={logout} title="Log out" aria-label="Log out"><Icon name="logout" /></button>
          </div>
        </header>
        <section className="content">{children}</section>
      </main>
    </div>
  );
}
