import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { ensureAdmin } from "@/lib/seed";
import { publicUser, setSessionCookie } from "@/lib/auth";
import { fail, json, readJson } from "@/lib/http";
import User from "@/models/User";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Used to keep the response time similar when the username does not exist.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

export async function POST(req) {
  const body = await readJson(req);
  if (!body) return fail("Invalid request.");

  const username = String(body.username || "").trim().toLowerCase();
  const password = String(body.password || "");
  if (!username || !password) return fail("Please enter your username and password.");

  try {
    await connectDB();
    await ensureAdmin();
  } catch (err) {
    console.error("[login] database error:", err);
    return fail("Cannot connect to the database. Check MONGODB_URI in the .env file.", 500);
  }

  const user = await User.findOne({ username }).select("+passwordHash");
  const passwordOk = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);

  if (!user || !passwordOk) return fail("Invalid username or password.", 401);
  if (!user.isActive) return fail("Your account is deactivated. Please contact the admin.", 403);

  user.lastLoginAt = new Date();
  await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: user.lastLoginAt } });
  await setSessionCookie(user._id);

  return json({ user: publicUser(user) });
}
