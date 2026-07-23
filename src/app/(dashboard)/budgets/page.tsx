import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function BudgetsPage() {
  const session = await getServerSession(authOptions);

  const budgets = await db.budget.findMany({
    where: { userId: session!.user!.id! },
    include: { category: true },
    orderBy: { createdAt: "desc" },
  });

  const now = new Date();
  const budgetsWithProgress = await Promise.all(
    budgets.map(async (budget) => {
      const spent = await db.transaction.aggregate({
        where: {
          userId: session!.user!.id!,
          categoryId: budget.categoryId,
          type: "expense",
          date: { gte: budget.startDate, lte: budget.endDate },
        },
        _sum: { amount: true },
      });

      const spentAmount = Number(spent._sum.amount || 0);
      const budgetAmount = Number(budget.amount);
      const percentage =
        budgetAmount > 0 ? (spentAmount / budgetAmount) * 100 : 0;
      const isOverBudget = spentAmount > budgetAmount;
      const isActive = now >= budget.startDate && now <= budget.endDate;

      return {
        ...budget,
        spent: spentAmount,
        remaining: budgetAmount - spentAmount,
        percentage: Math.min(percentage, 100),
        isOverBudget,
        isActive,
      };
    })
  );

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Budgets</h1>
          <p className="text-slate-600">
            Track your spending against your limits
          </p>
        </div>
        <Link
          href="/budgets/new"
          className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
        >
          Add Budget
        </Link>
      </div>

      {budgetsWithProgress.length === 0 ? (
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
                d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z"
              />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-slate-900">
            No budgets yet
          </h3>
          <p className="mt-2 text-slate-500">
            Create budgets to track your spending
          </p>
          <Link
            href="/budgets/new"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
          >
            Create your first budget
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {budgetsWithProgress.map((budget) => (
            <Link
              key={budget.id}
              href={`/budgets/${budget.id}`}
              className="block rounded-xl bg-white p-6 shadow-sm border border-slate-200 hover:border-slate-300 transition-colors"
            >
              <div className="mb-4 flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <div
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: budget.category.color }}
                    />
                    <h3 className="font-semibold text-slate-900">
                      {budget.category.name}
                    </h3>
                  </div>
                  <p className="mt-1 text-sm text-slate-500 capitalize">
                    {budget.period}
                  </p>
                </div>
                {budget.isActive && (
                  <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
                    Active
                  </span>
                )}
              </div>

              <div className="mb-2">
                <div className="flex items-baseline justify-between text-sm">
                  <span className="text-slate-600">
                    GH₵
                    {budget.spent.toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                    })}{" "}
                    spent
                  </span>
                  <span className="text-slate-500">
                    of GH₵
                    {Number(budget.amount).toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                    })}
                  </span>
                </div>
              </div>

              <div className="mb-2 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all ${
                    budget.isOverBudget
                      ? "bg-red-500"
                      : budget.percentage > 80
                        ? "bg-amber-500"
                        : "bg-emerald-500"
                  }`}
                  style={{ width: `${budget.percentage}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-sm">
                <span
                  className={`font-medium ${
                    budget.isOverBudget ? "text-red-600" : "text-slate-600"
                  }`}
                >
                  {budget.isOverBudget
                    ? `GH₵${Math.abs(budget.remaining).toLocaleString("en-US", { minimumFractionDigits: 2 })} over budget`
                    : `GH₵${budget.remaining.toLocaleString("en-US", { minimumFractionDigits: 2 })} remaining`}
                </span>
                <span className="text-slate-500">
                  {budget.percentage.toFixed(0)}%
                </span>
              </div>

              <p className="mt-3 text-xs text-slate-400">
                {new Date(budget.startDate).toLocaleDateString()} -{" "}
                {new Date(budget.endDate).toLocaleDateString()}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
