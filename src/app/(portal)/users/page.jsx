import { requireAdmin } from "@/lib/auth";
import UsersAdmin from "@/components/UsersAdmin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Users" };

export default async function UsersPage() {
  const admin = await requireAdmin();
  return <UsersAdmin meId={admin.id} />;
}
