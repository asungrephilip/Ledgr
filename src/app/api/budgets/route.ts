import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const budgets = await db.budget.findMany({
    where: { userId: session.user.id },
    include: {
      category: true,
    },
    orderBy: { createdAt: "desc" },
  });

  const now = new Date();
  const budgetsWithSpent = await Promise.all(
    budgets.map(async (budget) => {
      const spent = await db.transaction.aggregate({
        where: {
          userId: session.user.id,
          categoryId: budget.categoryId,
          type: "expense",
          date: { gte: budget.startDate, lte: budget.endDate },
        },
        _sum: { amount: true },
      });

      return {
        ...budget,
        spent: Number(spent._sum.amount || 0),
        remaining: Number(budget.amount) - Number(spent._sum.amount || 0),
        isActive: now >= budget.startDate && now <= budget.endDate,
      };
    })
  );

  return NextResponse.json({ success: true, data: budgetsWithSpent });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { categoryId, amount, period, startDate, endDate } = body;

    if (!categoryId || !amount || !period || !startDate || !endDate) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 }
      );
    }

    const budget = await db.budget.create({
      data: {
        userId: session.user.id,
        categoryId,
        amount: parseFloat(amount),
        period,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
      },
      include: { category: true },
    });

    return NextResponse.json({ success: true, data: budget }, { status: 201 });
  } catch (error) {
    console.error("Budget error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
