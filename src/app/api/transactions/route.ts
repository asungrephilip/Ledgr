import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");
  const categoryId = searchParams.get("categoryId");
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");
  const accountId = searchParams.get("accountId");

  const where: Record<string, unknown> = { userId: session.user.id };
  if (type) where.type = type;
  if (categoryId) where.categoryId = categoryId;
  if (accountId) where.financialAccountId = accountId;
  if (startDate || endDate) {
    where.date = {};
    if (startDate)
      (where.date as Record<string, Date>).gte = new Date(startDate);
    if (endDate) (where.date as Record<string, Date>).lte = new Date(endDate);
  }

  const transactions = await db.transaction.findMany({
    where,
    include: { category: true, financialAccount: true },
    orderBy: { date: "desc" },
  });

  return NextResponse.json({ success: true, data: transactions });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const {
      type,
      amount,
      description,
      date,
      notes,
      categoryId,
      financialAccountId,
    } = body;

    if (!type || !amount || !description) {
      return NextResponse.json(
        { error: "Type, amount, and description are required" },
        { status: 400 }
      );
    }

    const transaction = await db.transaction.create({
      data: {
        userId: session.user.id,
        type,
        amount: parseFloat(amount),
        description,
        date: date ? new Date(date) : new Date(),
        notes,
        categoryId: categoryId || null,
        financialAccountId: financialAccountId || null,
      },
      include: { category: true, financialAccount: true },
    });

    if (financialAccountId) {
      const balanceChange =
        type === "income" ? parseFloat(amount) : -parseFloat(amount);
      await db.financialAccount.update({
        where: { id: financialAccountId },
        data: { balance: { increment: balanceChange } },
      });
    }

    return NextResponse.json(
      { success: true, data: transaction },
      { status: 201 }
    );
  } catch (error) {
    console.error("Transaction error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
