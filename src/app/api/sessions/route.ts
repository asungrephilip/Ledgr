import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import crypto from "crypto";

function parseDeviceName(userAgent: string | null): string {
  if (!userAgent) return "Unknown Device";

  if (/windows/i.test(userAgent)) {
    if (/edge/i.test(userAgent)) return "Edge on Windows";
    if (/chrome/i.test(userAgent)) return "Chrome on Windows";
    if (/firefox/i.test(userAgent)) return "Firefox on Windows";
    return "Windows Browser";
  }
  if (/iphone/i.test(userAgent)) return "iPhone";
  if (/ipad/i.test(userAgent)) return "iPad";
  if (/macintosh|mac os/i.test(userAgent)) {
    if (/chrome/i.test(userAgent)) return "Chrome on Mac";
    if (/firefox/i.test(userAgent)) return "Firefox on Mac";
    if (/safari/i.test(userAgent)) return "Safari on Mac";
    return "Mac Browser";
  }
  if (/android/i.test(userAgent)) return "Android Device";
  if (/linux/i.test(userAgent)) return "Linux Browser";
  return "Unknown Device";
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sessions = await db.loginSession.findMany({
    where: { userId: session.user.id },
    orderBy: { lastActiveAt: "desc" },
  });

  return NextResponse.json({ success: true, data: sessions });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const userAgent = req.headers.get("user-agent") || null;
    const forwarded = req.headers.get("x-forwarded-for");
    const ipAddress = forwarded?.split(",")[0] || null;
    const token = crypto.randomUUID();

    const existingSession = await db.loginSession.findFirst({
      where: {
        userId: session.user.id,
        userAgent: userAgent || "",
        ipAddress: ipAddress || "",
      },
    });

    if (existingSession) {
      await db.loginSession.update({
        where: { id: existingSession.id },
        data: { lastActiveAt: new Date(), token },
      });
      return NextResponse.json({
        success: true,
        data: { ...existingSession, token },
      });
    }

    const loginSession = await db.loginSession.create({
      data: {
        userId: session.user.id,
        token,
        deviceName: parseDeviceName(userAgent),
        userAgent,
        ipAddress,
      },
    });

    return NextResponse.json(
      { success: true, data: loginSession },
      { status: 201 }
    );
  } catch (error) {
    console.error("Session record error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
