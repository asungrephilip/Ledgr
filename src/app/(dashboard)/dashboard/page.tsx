import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  const [accounts, transactions, budgets] = await Promise.all([
    db.financialAccount.findMany({
      where: { userId: session!.user!.id! },
    }),
    db.transaction.findMany({
      where: { userId: session!.user!.id! },
      include: { category: true },
      orderBy: { date: "desc" },
      take: 5,
    }),
    db.budget.findMany({
      where: { userId: session!.user!.id! },
      include: { category: true },
    }),
  ]);

  const totalBalance = accounts.reduce(
    (sum, acc) => sum + Number(acc.balance),
    0
  );

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  const monthlyTransactions = await db.transaction.findMany({
    where: {
      userId: session!.user!.id!,
      date: { gte: startOfMonth, lte: endOfMonth },
    },
  });

  const monthlyIncome = monthlyTransactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const monthlyExpenses = monthlyTransactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-600">
          Welcome back, {session!.user!.name || "there"}!
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl bg-white p-6 shadow-sm border border-slate-200">
          <p className="text-sm font-medium text-slate-500">Total Balance</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            GH₵
            {totalBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Across {accounts.length} account{accounts.length !== 1 ? "s" : ""}
          </p>
        </div>

        <div className="rounded-xl bg-white p-6 shadow-sm border border-slate-200">
          <p className="text-sm font-medium text-slate-500">
            Income This Month
          </p>
          <p className="mt-2 text-3xl font-bold text-emerald-600">
            GH₵
            {monthlyIncome.toLocaleString("en-US", {
              minimumFractionDigits: 2,
            })}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {monthlyTransactions.filter((t) => t.type === "income").length}{" "}
            transactions
          </p>
        </div>

        <div className="rounded-xl bg-white p-6 shadow-sm border border-slate-200">
          <p className="text-sm font-medium text-slate-500">
            Expenses This Month
          </p>
          <p className="mt-2 text-3xl font-bold text-red-600">
            GH₵
            {monthlyExpenses.toLocaleString("en-US", {
              minimumFractionDigits: 2,
            })}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {monthlyTransactions.filter((t) => t.type === "expense").length}{" "}
            transactions
          </p>
        </div>

        <div className="rounded-xl bg-white p-6 shadow-sm border border-slate-200">
          <p className="text-sm font-medium text-slate-500">Active Budgets</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {budgets.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Categories tracked</p>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl bg-white p-6 shadow-sm border border-slate-200">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">
              Recent Transactions
            </h2>
            <Link
              href="/transactions"
              className="text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              View all
            </Link>
          </div>
          {transactions.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-slate-500">No transactions yet</p>
              <Link
                href="/transactions/new"
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
              >
                Add your first transaction
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {transactions.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 p-3"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="h-8 w-8 rounded-full"
                      style={{
                        backgroundColor: t.category?.color || "#e2e8f0",
                      }}
                    />
                    <div>
                      <p className="font-medium text-slate-900">
                        {t.description}
                      </p>
                      <p className="text-xs text-slate-500">
                        {t.category?.name || "Uncategorized"} &middot;{" "}
                        {new Date(t.date).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`font-semibold ${
                      t.type === "income" ? "text-emerald-600" : "text-red-600"
                    }`}
                  >
                    {t.type === "income" ? "+" : "-"}GH₵
                    {Number(t.amount).toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl bg-white p-6 shadow-sm border border-slate-200">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">
              Quick Actions
            </h2>
          </div>
          <div className="space-y-3">
            <Link
              href="/transactions/new"
              className="flex items-center gap-3 rounded-lg border border-slate-200 p-4 hover:bg-slate-50 transition-colors"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600">
                <svg
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 6v12m-3-2.818.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                  />
                </svg>
              </div>
              <div>
                <p className="font-medium text-slate-900">Add Transaction</p>
                <p className="text-sm text-slate-500">
                  Record income or expense
                </p>
              </div>
            </Link>

            <Link
              href="/budgets/new"
              className="flex items-center gap-3 rounded-lg border border-slate-200 p-4 hover:bg-slate-50 transition-colors"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 text-amber-600">
                <svg
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z"
                  />
                </svg>
              </div>
              <div>
                <p className="font-medium text-slate-900">Set Budget</p>
                <p className="text-sm text-slate-500">
                  Create a spending budget
                </p>
              </div>
            </Link>

            <Link
              href="/categories"
              className="flex items-center gap-3 rounded-lg border border-slate-200 p-4 hover:bg-slate-50 transition-colors"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100 text-purple-600">
                <svg
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9.568 3H5.25A2.25 2.25 0 0 0 3 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 0 0 5.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 0 0 9.568 3Z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 6h.008v.008H6V6Z"
                  />
                </svg>
              </div>
              <div>
                <p className="font-medium text-slate-900">Manage Categories</p>
                <p className="text-sm text-slate-500">
                  Organize your transactions
                </p>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
