import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const users = await db.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ success: true, data: users });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to fetch users" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { name, sessionTimeout } = body;

    const updateData: { name?: string; sessionTimeout?: number } = {};

    if (name !== undefined) {
      if (typeof name !== "string" || name.trim().length === 0) {
        return NextResponse.json(
          { success: false, error: "Name is required" },
          { status: 400 }
        );
      }
      updateData.name = name.trim();
    }

    if (sessionTimeout !== undefined) {
      if (typeof sessionTimeout !== "number" || sessionTimeout < 1 || sessionTimeout > 1440) {
        return NextResponse.json(
          { success: false, error: "Timeout must be between 1 and 1440 minutes" },
          { status: 400 }
        );
      }
      updateData.sessionTimeout = Math.round(sessionTimeout);
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { success: false, error: "No fields to update" },
        { status: 400 }
      );
    }

    const updatedUser = await db.user.update({
      where: { id: session.user.id },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        sessionTimeout: true,
      },
    });

    return NextResponse.json({ success: true, data: updatedUser });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to update user" },
      { status: 500 }
    );
  }
}
