"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Logo from "./Logo";
import Icon from "./Icon";
import { api } from "@/lib/client";

const PORTFOLIO = process.env.NEXT_PUBLIC_PORTFOLIO_URL || "https://portfolio-web-psi-rosy.vercel.app/";

export default function Shell({ user, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(null); // "bell" | "profile" | null
  const topRef = useRef(null);

  const items = [
    { href: "/dashboard", label: "Dashboard", icon: "home" },
    { href: "/attendance", label: "Attendance", icon: "file" },
    { href: "/sar", label: "SAR", icon: "chart" },
    ...(user.role === "admin" ? [{ href: "/users", label: "Users", icon: "users" }] : []),
    { href: "/profile", label: "Profile", icon: "user" },
  ];

  useEffect(() => {
    const close = (e) => { if (topRef.current && !topRef.current.contains(e.target)) setOpen(null); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  useEffect(() => setOpen(null), [pathname]);

  const logout = async () => {
    try {
      await api("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  };

  const search = (e) => {
    e.preventDefault();
    const q = query.trim().toLowerCase();
    if (!q) return;
    const hit = items.find((m) => m.label.toLowerCase().includes(q))
      || (q.includes("clean") || q.includes("report") ? items[1] : null)
      || (q.includes("sar") ? items[2] : null);
    if (hit) { router.push(hit.href); setQuery(""); }
  };

  return (
    <div className={`portal ${collapsed ? "collapsed" : ""}`}>
      <aside className="sidebar">
        <div className="logo"><Logo width={190} /></div>
        <nav className="menu">
          {items.map((m) => {
            const active = pathname === m.href || pathname.startsWith(m.href + "/");
            return (
              <Link key={m.href} href={m.href} title={m.label} className={`menu-item ${active ? "active" : ""}`} aria-current={active ? "page" : undefined}>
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
        <header className="topbar" ref={topRef}>
          <button className="icon-btn menu-toggle" onClick={() => setCollapsed((c) => !c)} aria-label="Toggle sidebar"><Icon name="menu" /></button>
          <form className="searchbox" onSubmit={search} role="search">
            <Icon name="search" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search here..." aria-label="Search" />
          </form>
          <span className="top-title">AK × Aptech</span>

          <span className="made-by">Made by <b>AK</b></span>
          <a className="portfolio-btn" href={PORTFOLIO} target="_blank" rel="noopener noreferrer">Visit Portfolio ↗</a>

          <div className="dropdown-wrap">
            <button className="icon-btn" onClick={() => setOpen(open === "bell" ? null : "bell")} aria-label="Notifications"><Icon name="bell" /></button>
            {open === "bell" && <div className="dropdown notif"><b>Notifications</b><p>You&apos;re all caught up.</p></div>}
          </div>

          <div className="dropdown-wrap">
            <button className="profile" onClick={() => setOpen(open === "profile" ? null : "profile")} aria-label="Account menu">
              <div className="avatar">{user.name.charAt(0).toUpperCase()}</div>
              <span className="profile-name">{user.name}</span>
              <span className="chev"><Icon name="chevron" /></span>
            </button>
            {open === "profile" && (
              <div className="dropdown">
                <Link href="/profile" className="dd-item"><Icon name="user" /> Profile</Link>
                <button className="dd-item" onClick={logout}><Icon name="logout" /> Log out</button>
              </div>
            )}
          </div>
        </header>
        <section className="content">{children}</section>
      </main>
    </div>
  );
}
