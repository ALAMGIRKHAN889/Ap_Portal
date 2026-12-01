import bcrypt from "bcryptjs";
import User from "@/models/User";
import { isDuplicateKey } from "@/lib/http";

// Creates the first admin from .env when the database has no admin yet.
export async function ensureAdmin() {
  if (await User.exists({ role: "admin" })) return;

  const password = process.env.ADMIN_PASSWORD;
  if (!password) throw new Error("No admin exists yet. Set ADMIN_PASSWORD in the .env file.");

  try {
    await User.create({
      name: process.env.ADMIN_NAME || "Admin",
      username: (process.env.ADMIN_USERNAME || "admin").trim().toLowerCase(),
      passwordHash: await bcrypt.hash(password, 10),
      role: "admin",
    });
  } catch (err) {
    if (!isDuplicateKey(err)) throw err; // another request created it first
  }
}
