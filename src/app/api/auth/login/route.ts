import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession, verifyPassword } from "@/lib/auth";

export async function POST(request: Request) {
  const data = await request.formData();
  const username = String(data.get("username") || "").trim();
  const password = String(data.get("password") || "");

  const user = await prisma.user.findUnique({ where: { username } });

  if (!user || user.status !== "ACTIVE") {
    return NextResponse.redirect(new URL("/login?error=Invalid%20credentials", request.url));
  }

  const isValid = await verifyPassword(password, user.passwordHash);
  if (!isValid) {
    return NextResponse.redirect(new URL("/login?error=Invalid%20credentials", request.url));
  }

  await createSession({
    userId: user.id,
    username: user.username,
    fullName: user.fullName,
    role: user.role,
  });

  await prisma.user.update({ where: { id: user.id }, data: { lastLogin: new Date() } });

  return NextResponse.redirect(new URL("/dashboard", request.url));
}
