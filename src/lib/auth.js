import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";

export const COOKIE_NAME = "aptech_session";
const sessionDays = () => Number(process.env.SESSION_DAYS) || 7;

function secretKey() {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 16) throw new Error("JWT_SECRET is missing or too short in the .env file.");
  return new TextEncoder().encode(s);
}

export function publicUser(u) {
  return {
    id: String(u._id),
    name: u.name,
    username: u.username,
    email: u.email || "",
    phone: u.phone || "",
    role: u.role,
    isActive: u.isActive,
    lastLoginAt: u.lastLoginAt ? new Date(u.lastLoginAt).toISOString() : null,
    createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : null,
  };
}

export async function setSessionCookie(userId) {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime(`${sessionDays()}d`)
    .sign(secretKey());

  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: sessionDays() * 24 * 60 * 60,
  });
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}

// Reads the cookie, then re-checks the user in the database on every request,
// so a deactivated user is locked out immediately.
export async function getSessionUser() {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    await connectDB();
    const user = await User.findById(payload.sub).lean();
    if (!user || !user.isActive) return null;
    return publicUser(user);
  } catch {
    return null;
  }
}

// For pages (server components)
export async function requireUser() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/dashboard");
  return user;
}

// For API routes: returns { user } or { error: Response }
export async function guard({ admin = false } = {}) {
  const user = await getSessionUser();
  if (!user) {
    return { error: NextResponse.json({ message: "Please log in again." }, { status: 401 }) };
  }
  if (admin && user.role !== "admin") {
    return { error: NextResponse.json({ message: "Admin access required." }, { status: 403 }) };
  }
  return { user };
}
