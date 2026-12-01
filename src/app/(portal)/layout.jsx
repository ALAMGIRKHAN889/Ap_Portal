import { requireUser } from "@/lib/auth";
import Shell from "@/components/Shell";

export const dynamic = "force-dynamic";

export default async function PortalLayout({ children }) {
  const user = await requireUser();
  return <Shell user={{ name: user.name, username: user.username, role: user.role }}>{children}</Shell>;
}
