import { NextResponse } from "next/server";

export const json = (data, status = 200) => NextResponse.json(data, { status });
export const fail = (message, status = 400, extra = {}) =>
  NextResponse.json({ message, ...extra }, { status });

export async function readJson(req) {
  try {
    const body = await req.json();
    return body && typeof body === "object" ? body : {};
  } catch {
    return null;
  }
}

export const isDuplicateKey = (err) => err && (err.code === 11000 || err.code === 11001);
