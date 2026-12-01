import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { guard, publicUser } from "@/lib/auth";
import { fail, json, readJson } from "@/lib/http";
import { MIN_PASSWORD, checkProfileFields, cleanText } from "@/lib/validate";
import User from "@/models/User";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Admin: activate / deactivate, reset password, change name or role
export async function PATCH(req, { params }) {
  const g = await guard({ admin: true });
  if (g.error) return g.error;

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) return fail("Invalid user id.");

  const body = await readJson(req);
  if (!body) return fail("Invalid request.");

  const isSelf = id === g.user.id;
  const update = {};

  if ("isActive" in body) {
    if (isSelf && !body.isActive) return fail("You cannot deactivate your own account.");
    update.isActive = Boolean(body.isActive);
  }

  if ("role" in body) {
    if (!["admin", "user"].includes(body.role)) return fail("Invalid role.");
    if (isSelf && body.role !== "admin") return fail("You cannot remove your own admin role.");
    update.role = body.role;
  }

  if ("name" in body) {
    const name = cleanText(body.name);
    const problem = checkProfileFields({ name });
    if (problem) return fail(problem);
    update.name = name;
  }

  if (body.password !== undefined && body.password !== "") {
    const password = String(body.password);
    if (password.length < MIN_PASSWORD) return fail(`Password must be at least ${MIN_PASSWORD} characters.`);
    update.passwordHash = await bcrypt.hash(password, 10);
  }

  if (!Object.keys(update).length) return fail("Nothing to update.");

  await connectDB();
  const user = await User.findByIdAndUpdate(id, { $set: update }, { new: true }).lean();
  if (!user) return fail("User not found.", 404);
  return json({ user: publicUser(user) });
}
