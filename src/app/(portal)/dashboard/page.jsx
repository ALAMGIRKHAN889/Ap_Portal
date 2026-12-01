import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { SERVICES } from "@/lib/services";
import Icon from "@/components/Icon";

export const dynamic = "force-dynamic";

function fmt(iso) {
  if (!iso) return "First login";
  return new Date(iso).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" });
}

export default async function DashboardPage() {
  const user = await requireUser();
  const isAdmin = user.role === "admin";

  const stats = [
    { icon: "grid", label: "Services", value: `${SERVICES.length} Available`, href: "#services", tone: "blue" },
    { icon: "shield", label: "Role", value: isAdmin ? "Admin" : "User", href: isAdmin ? "/users" : "/profile", tone: "violet" },
    { icon: "clock", label: "Last Login", value: fmt(user.lastLoginAt), href: "/profile", tone: "green" },
    { icon: "user", label: "Profile", value: "View Details", href: "/profile", tone: "orange" },
  ];

  return (
    <>
      <section className="hero-banner">
        <div className="hero-text">
          <h1>Welcome back, <span>{user.name}!</span></h1>
          <p>Let&apos;s get your Aptech work done today.</p>
          <a className="hero-btn" href="#services">Explore Services <Icon name="arrow" /></a>
        </div>
        <div className="hero-art" aria-hidden="true">
          <i /><i /><i />
        </div>
      </section>

      <div className="stat-row">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className={`stat-card ${s.tone}`}>
            <span className="stat-ico"><Icon name={s.icon} /></span>
            <b>{s.label}</b>
            <small>{s.value}</small>
          </Link>
        ))}
      </div>

      <div className="dash-grid">
        <div className="panel" id="services">
          <h2 className="panel-title">Quick Access</h2>
          <div className="services-grid">
            {SERVICES.map((s, i) => (
              <Link key={s.id} href={s.href} className="service-card" style={{ "--i": i }}>
                <div className={`service-icon ${s.plain ? "plain" : ""}`}>
                  <img src={s.img} alt="" />
                </div>
                <h3>{s.name}</h3>
                <p>{s.desc}</p>
                <div className="arrow"><Icon name="arrow" /></div>
              </Link>
            ))}
          </div>
        </div>

        <aside className="panel account">
          <h2 className="panel-title">My Account</h2>
          <div className="acc-head">
            <div className="avatar big">{user.name.charAt(0).toUpperCase()}</div>
            <div>
              <b>{user.name}</b>
              <small>@{user.username}</small>
            </div>
          </div>
          <ul className="acc-list">
            <li><span>Role</span><em className={`badge ${user.role}`}>{user.role}</em></li>
            {user.email && <li><span>Email</span><em>{user.email}</em></li>}
            {user.phone && <li><span>Phone</span><em>{user.phone}</em></li>}
            <li><span>Last login</span><em>{fmt(user.lastLoginAt)}</em></li>
          </ul>
          <Link href="/profile" className="btn ghost block acc-btn">Manage Profile</Link>
        </aside>
      </div>
    </>
  );
}
