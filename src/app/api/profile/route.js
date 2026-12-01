import { connectDB } from "@/lib/db";
import { guard, publicUser } from "@/lib/auth";
import { fail, isDuplicateKey, json, readJson } from "@/lib/http";
import { checkProfileFields, cleanText } from "@/lib/validate";
import User from "@/models/User";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// A user edits their OWN name, username, email and phone. Password is admin-only.
export async function PATCH(req) {
  const g = await guard();
  if (g.error) return g.error;

  const body = await readJson(req);
  if (!body) return fail("Invalid request.");
  if (body.password !== undefined || body.role !== undefined || body.isActive !== undefined) {
    return fail("Only the admin can change the password, role or status.", 403);
  }

  const fields = {};
  if ("name" in body) fields.name = cleanText(body.name);
  if ("username" in body) fields.username = cleanText(body.username, 30).toLowerCase();
  if ("email" in body) fields.email = cleanText(body.email, 120).toLowerCase();
  if ("phone" in body) fields.phone = cleanText(body.phone, 20);

  const problem = checkProfileFields(fields);
  if (problem) return fail(problem);
  if (!Object.keys(fields).length) return fail("Nothing to update.");

  try {
    await connectDB();
    const user = await User.findByIdAndUpdate(g.user.id, { $set: fields }, { new: true }).lean();
    if (!user) return fail("User not found.", 404);
    return json({ user: publicUser(user) });
  } catch (err) {
    if (isDuplicateKey(err)) return fail("That username is already taken.", 409);
    console.error("[profile]", err);
    return fail("Could not save your profile.", 500);
  }
}
