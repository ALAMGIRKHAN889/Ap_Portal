// Small fetch helpers used by the client components.
export const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "";
export const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export async function api(path, { method = "GET", body, form } = {}) {
  const options = { method, credentials: "include", headers: {} };
  if (form) {
    options.body = form;
  } else if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }
  return fetch(API_BASE + path, options);
}

export async function apiJson(path, options = {}) {
  const { noRedirect, ...rest } = options;
  const res = await api(path, rest);
  let data = {};
  try {
    data = await res.json();
  } catch {
    /* empty body */
  }
  if (!res.ok) {
    if (res.status === 401 && !noRedirect && typeof window !== "undefined") {
      window.location.href = "/login";
    }
    const err = new Error(data.message || "Something went wrong.");
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export function base64ToBlob(b64, type = XLSX_MIME) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type });
}

export function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function formatDate(iso) {
  if (!iso) return "Never";
  return new Date(iso).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}
