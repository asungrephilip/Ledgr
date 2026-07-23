import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const budget = await db.budget.findFirst({
    where: { id, userId: session.user.id },
    include: { category: true },
  });

  if (!budget) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const spent = await db.transaction.aggregate({
    where: {
      userId: session.user.id,
      categoryId: budget.categoryId,
      type: "expense",
      date: { gte: budget.startDate, lte: budget.endDate },
    },
    _sum: { amount: true },
  });

  return NextResponse.json({
    success: true,
    data: {
      ...budget,
      spent: Number(spent._sum.amount || 0),
      remaining: Number(budget.amount) - Number(spent._sum.amount || 0),
    },
  });
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await req.json();
    const { categoryId, amount, period, startDate, endDate } = body;

    const existing = await db.budget.findFirst({
      where: { id, userId: session.user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const budget = await db.budget.update({
      where: { id },
      data: {
        ...(categoryId && { categoryId }),
        ...(amount && { amount: parseFloat(amount) }),
        ...(period && { period }),
        ...(startDate && { startDate: new Date(startDate) }),
        ...(endDate && { endDate: new Date(endDate) }),
      },
      include: { category: true },
    });

    return NextResponse.json({ success: true, data: budget });
  } catch (error) {
    console.error("Budget update error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await db.budget.findFirst({
    where: { id, userId: session.user.id },
  });

  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await db.budget.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
