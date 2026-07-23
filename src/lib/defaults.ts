import { db } from "@/lib/db";

export const DEFAULT_EXPENSE_CATEGORIES = [
  { name: "Groceries", color: "#22c55e" },
  { name: "Rent", color: "#ef4444" },
  { name: "Utilities", color: "#f59e0b" },
  { name: "Transportation", color: "#3b82f6" },
  { name: "Dining Out", color: "#f97316" },
  { name: "Entertainment", color: "#8b5cf6" },
  { name: "Shopping", color: "#ec4899" },
  { name: "Healthcare", color: "#14b8a6" },
  { name: "Subscriptions", color: "#6366f1" },
  { name: "Personal Care", color: "#a855f7" },
];

export const DEFAULT_INCOME_CATEGORIES = [
  { name: "Salary", color: "#22c55e" },
  { name: "Freelance", color: "#14b8a6" },
  { name: "Investments", color: "#3b82f6" },
  { name: "Other Income", color: "#84cc16" },
];

export const DEFAULT_ACCOUNTS = [
  { name: "Cash", type: "cash", source: "Physical Wallet" },
  { name: "Checking Account", type: "checking", source: "Bank" },
  { name: "Savings Account", type: "savings", source: "Bank" },
];

export async function seedDefaultsForUser(userId: string) {
  const existingCategories = await db.category.count({
    where: { userId },
  });

  if (existingCategories > 0) {
    return false;
  }

  await db.category.createMany({
    data: [
      ...DEFAULT_EXPENSE_CATEGORIES.map((c) => ({
        userId,
        name: c.name,
        type: "expense" as const,
        color: c.color,
      })),
      ...DEFAULT_INCOME_CATEGORIES.map((c) => ({
        userId,
        name: c.name,
        type: "income" as const,
        color: c.color,
      })),
    ],
  });

  await db.financialAccount.createMany({
    data: DEFAULT_ACCOUNTS.map((a) => ({
      userId,
      name: a.name,
      type: a.type,
      source: a.source,
    })),
  });

  return true;
}
