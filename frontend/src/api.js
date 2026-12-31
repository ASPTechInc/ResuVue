// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

/** Carries the HTTP status or 0 if there was no answer at all. */
export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function send(method, path, body) {
  try {
    return await fetch(`/api${path}`, {
      method,
      headers: body && { "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Cannot reach the server. Check your connection.");
  }
}

async function request(method, path, body) {
  const response = await send(method, path, body);
  if (response.status === 204) return undefined;
  // A proxy in front of the server may answer with an HTML error page
  const data = await response.json().catch(() => undefined);
  if (!response.ok || data === undefined) {
    throw new ApiError(response.status, data?.error ?? "The server is not responding. Try again shortly.");
  }
  return data;
}

export const api = {
  get: path => request("GET", path),
  post: (path, body) => request("POST", path, body),
  put: (path, body) => request("PUT", path, body),
  delete: (path, body) => request("DELETE", path, body),
};

/** Saves a file from the API under the name the server gave it. Unlike a plain link, this can report an error. */
export async function downloadFrom(path) {
  const response = await send("GET", path);
  if (!response.ok) {
    const data = await response.json().catch(() => undefined);
    throw new ApiError(response.status, data?.error ?? "The server is not responding. Try again shortly.");
  }
  const header = response.headers.get("Content-Disposition") ?? "";
  // Names with accents come encoded, after filename*=
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(header)?.[1];
  const name = encoded ? decodeURIComponent(encoded) : /filename="?([^";]*)/.exec(header)?.[1];
  downloadBlob(await response.blob(), name ?? "resume.pdf");
}

/** Saves a file by clicking a link that is never shown. */
function download(url, filename) {
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  download(url, filename);
  // Not at once, because the browser may still be reading it
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
