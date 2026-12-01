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
          <svg viewBox="0 0 520 260" preserveAspectRatio="xMaxYMax slice">
            <defs>
              <linearGradient id="bld" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5b86d6" /><stop offset="1" stopColor="#14307f" /></linearGradient>
              <pattern id="win" width="22" height="20" patternUnits="userSpaceOnUse"><rect x="3" y="3" width="16" height="13" fill="#bcd4ff" opacity=".55" /></pattern>
            </defs>
            <polygon points="150,260 150,70 330,20 330,260" fill="url(#bld)" />
            <polygon points="150,70 330,20 330,260 150,260" fill="url(#win)" />
            <polygon points="330,20 470,60 470,260 330,260" fill="#1b3d96" opacity=".95" />
            <polygon points="330,20 470,60 470,260 330,260" fill="url(#win)" opacity=".7" />
            <polygon points="80,260 80,150 150,130 150,260" fill="#223f8f" opacity=".8" />
            <text x="250" y="105" transform="rotate(-9 250 105)" fill="#fff" fontFamily="Georgia, serif" fontStyle="italic" fontWeight="700" fontSize="34">Aptech</text>
            <path d="M200 260 L520 190 L520 260 Z" fill="#fdb913" />
          </svg>
        </div>
      </section>

      <div className="stat-row">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className={`stat-card ${s.tone}`}>
            <span className="stat-ico"><Icon name={s.icon} /></span>
            <span className="stat-txt">
              <b>{s.label}</b>
              <small>{s.value}</small>
            </span>
            <span className="stat-go"><Icon name="arrow" /></span>
          </Link>
        ))}
      </div>

      <div className="dash-grid">
        <div className="panel" id="services">
          <div className="panel-head"><h2 className="panel-title">Quick Access</h2></div>
          <div className="services-grid">
            {SERVICES.map((s, i) => (
              <Link key={s.id} href={s.href} className={`service-card tone-${i % 2}`} style={{ "--i": i }}>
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
          <div className="panel-head"><h2 className="panel-title">My Account</h2></div>
          <div className="acc-head">
            <div className="avatar big">{user.name.charAt(0).toUpperCase()}</div>
            <div>
              <b>{user.name}</b>
              <small className="cap">{user.role}</small>
            </div>
          </div>
          <ul className="acc-list">
            <li><span>Role</span><em className={`badge ${user.role}`}>{user.role}</em></li>
            {user.email && <li><span>Email</span><em>{user.email}</em></li>}
            {user.phone && <li><span>Phone</span><em>{user.phone}</em></li>}
            <li><span>Last login</span><em>{fmt(user.lastLoginAt)}</em></li>
          </ul>
          <Link href="/profile" className="btn ghost block acc-btn"><Icon name="settings" /> Manage Profile</Link>
        </aside>
      </div>
    </>
  );
}
