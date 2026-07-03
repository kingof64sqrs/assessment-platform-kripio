import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AdminNav } from "@/components/admin-nav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <div className="flex flex-col lg:flex-row flex-1 min-h-screen">
      <AdminNav adminName={session.name} />
      <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-10 py-5 sm:py-8">
        <div className="max-w-[1320px] mx-auto">{children}</div>
      </main>
    </div>
  );
}
