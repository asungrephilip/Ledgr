import Link from "next/link";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50">
      <main className="flex flex-col items-center gap-8 p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 text-white font-bold text-xl">
            L
          </div>
          <h1 className="text-4xl font-bold text-slate-900">Ledgr</h1>
        </div>
        <p className="max-w-md text-center text-lg text-slate-600">
          Take control of your finances. Track spending, manage budgets, and
          reach your financial goals.
        </p>
        <div className="flex gap-4">
          <Link
            href="/register"
            className="rounded-lg bg-slate-900 px-6 py-3 text-white transition-colors hover:bg-slate-800"
          >
            Get Started
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-slate-300 px-6 py-3 text-slate-700 transition-colors hover:bg-slate-100"
          >
            Sign In
          </Link>
        </div>
      </main>
    </div>
  );
}
