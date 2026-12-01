import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { SERVICES } from "@/lib/services";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();
  return (
    <>
      <div className="page-title">
        <h1>Services<span className="count">{SERVICES.length}</span></h1>
        <p>Welcome, {user.name}. Choose a service to get started.</p>
      </div>
      <div className="services-grid">
        {SERVICES.map((s, i) => (
          <Link key={s.id} href={s.href} className="service-card" style={{ "--i": i }}>
            <div className={`service-icon ${s.plain ? "plain" : ""}`}>
              <img src={s.img} alt="" />
            </div>
            <h3>{s.name}</h3>
            <p>{s.desc}</p>
            <div className="arrow">→</div>
          </Link>
        ))}
      </div>
    </>
  );
}
