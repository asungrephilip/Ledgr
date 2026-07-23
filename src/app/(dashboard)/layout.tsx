import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Navigation } from "@/components/navigation";
import Link from "next/link";
import { ProfileCircle } from "@/components/profile-circle";
import { seedDefaultsForUser } from "@/lib/defaults";
import { SessionRecorder } from "@/components/session-recorder";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login");
  }

  if (session.user.id) {
    await seedDefaultsForUser(session.user.id);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <SessionRecorder />
      <header className="bg-white border-b border-slate-200">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link href="/dashboard" className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white font-bold text-sm">
                L
              </div>
              <span className="text-xl font-bold text-slate-900">Ledgr</span>
            </Link>
          </div>
          <div className="flex items-center gap-4">
            <Navigation />
            <ProfileCircle />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
