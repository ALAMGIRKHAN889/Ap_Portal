export const USERNAME_RE = /^[a-z0-9._-]{3,30}$/;
export const MIN_PASSWORD = 6;

export function cleanText(value, max = 80) {
  return String(value ?? "").trim().slice(0, max);
}

export function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

// Returns an error message or "" when the profile fields are fine.
export function checkProfileFields({ name, username, email, phone }) {
  if (name !== undefined && name.length < 2) return "Name must be at least 2 characters.";
  if (username !== undefined && !USERNAME_RE.test(username)) {
    return "Username must be 3-30 characters: letters, numbers, dot, dash or underscore.";
  }
  if (email && !isEmail(email)) return "Please enter a valid email address.";
  if (phone && !/^[0-9+\-\s()]{6,20}$/.test(phone)) return "Please enter a valid phone number.";
  return "";
}
