import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { compare, hash } from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { UserRole } from "@prisma/client";

const SESSION_COOKIE = "teacherflow_session";
const EXPIRES_IN = "8h";

type SessionToken = {
  userId: string;
  username: string;
  fullName: string;
  role: UserRole;
};

function getJwtKey() {
  const secret = process.env.AUTH_SECRET;
  if (secret) {
    return new TextEncoder().encode(secret);
  }
  if (process.env.NODE_ENV === "development") {
    return new TextEncoder().encode("local-dev-secret-change-before-production");
  }
  throw new Error("AUTH_SECRET is required");
}

export async function hashPassword(raw: string) {
  return hash(raw, 12);
}

export async function verifyPassword(raw: string, hashed: string) {
  return compare(raw, hashed);
}

export async function createSession(payload: SessionToken) {
  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(EXPIRES_IN)
    .sign(getJwtKey());

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
}

export async function clearSession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function getSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getJwtKey());
    return payload as unknown as SessionToken;
  } catch {
    return null;
  }
}

export async function requireAuth() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export async function requireRole(roles: UserRole[]) {
  const session = await requireAuth();
  if (!roles.includes(session.role)) {
    redirect("/unauthorized");
  }
  return session;
}
