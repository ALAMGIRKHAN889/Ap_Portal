import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { guard, publicUser } from "@/lib/auth";
import { fail, isDuplicateKey, json, readJson } from "@/lib/http";
import { MIN_PASSWORD, USERNAME_RE, checkProfileFields, cleanText } from "@/lib/validate";
import User from "@/models/User";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Admin: list all users (with last login time)
export async function GET() {
  const g = await guard({ admin: true });
  if (g.error) return g.error;

  await connectDB();
  const users = await User.find().sort({ createdAt: -1 }).lean();
  return json({ users: users.map(publicUser) });
}

// Admin: create a new user account
export async function POST(req) {
  const g = await guard({ admin: true });
  if (g.error) return g.error;

  const body = await readJson(req);
  if (!body) return fail("Invalid request.");

  const name = cleanText(body.name);
  const username = cleanText(body.username, 30).toLowerCase();
  const password = String(body.password || "");
  const role = body.role === "admin" ? "admin" : "user";

  if (!name || !username || !password) return fail("Name, username and password are required.");
  const problem = checkProfileFields({ name, username });
  if (problem) return fail(problem);
  if (!USERNAME_RE.test(username)) return fail("Invalid username.");
  if (password.length < MIN_PASSWORD) return fail(`Password must be at least ${MIN_PASSWORD} characters.`);

  try {
    await connectDB();
    const user = await User.create({
      name,
      username,
      role,
      passwordHash: await bcrypt.hash(password, 10),
    });
    return json({ user: publicUser(user) }, 201);
  } catch (err) {
    if (isDuplicateKey(err)) return fail("That username is already taken.", 409);
    console.error("[users:create]", err);
    return fail("Could not create the user.", 500);
  }
}
