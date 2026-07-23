import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

const ACCOUNT_TYPES: Record<string, string> = {
  checking: "Checking",
  savings: "Savings",
  credit: "Credit Card",
  investment: "Investment",
  cash: "Cash",
};

export default async function AccountsPage() {
  const session = await getServerSession(authOptions);

  const accounts = await db.financialAccount.findMany({
    where: { userId: session!.user!.id! },
    orderBy: { createdAt: "desc" },
  });

  const totalBalance = accounts.reduce(
    (sum, acc) => sum + Number(acc.balance),
    0
  );

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Accounts</h1>
          <p className="text-slate-600">
            Total balance:{" "}
            <span className="font-semibold text-slate-900">
              GH₵
              {totalBalance.toLocaleString("en-US", {
                minimumFractionDigits: 2,
              })}
            </span>
          </p>
        </div>
        <Link
          href="/accounts/new"
          className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
        >
          Add Account
        </Link>
      </div>

      {accounts.length === 0 ? (
        <div className="rounded-xl bg-white p-12 shadow-sm border border-slate-200 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
            <svg
              className="h-8 w-8 text-slate-400"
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
          <h3 className="text-lg font-semibold text-slate-900">
            No accounts yet
          </h3>
          <p className="mt-2 text-slate-500">
            Add your first financial account
          </p>
          <Link
            href="/accounts/new"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
          >
            Add your first account
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {accounts.map((account) => (
            <Link
              key={account.id}
              href={`/accounts/${account.id}`}
              className="block rounded-xl bg-white p-6 shadow-sm border border-slate-200 hover:border-slate-300 transition-colors"
            >
              <div className="mb-4 flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-slate-900">
                    {account.name}
                  </h3>
                  <p className="text-sm text-slate-500">
                    {ACCOUNT_TYPES[account.type] || account.type}
                  </p>
                </div>
                {account.isActive && (
                  <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
                    Active
                  </span>
                )}
              </div>
              {account.source && (
                <p className="mb-2 text-xs text-slate-500">
                  Source: {account.source}
                </p>
              )}
              <p
                className={`text-2xl font-bold ${
                  Number(account.balance) >= 0
                    ? "text-slate-900"
                    : "text-red-600"
                }`}
              >
                GH₵
                {Number(account.balance).toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                })}
              </p>
              <p className="mt-1 text-xs text-slate-400">{account.currency}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
