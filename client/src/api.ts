let token: string | null = null;
try {
  token = localStorage.getItem("rh_token");
} catch {
  /* nincs tárhely */
}

export function setToken(t: string | null) {
  token = t;
  try {
    if (t) localStorage.setItem("rh_token", t);
    else localStorage.removeItem("rh_token");
  } catch {
    /* nincs tárhely */
  }
}

export const hasToken = () => !!token;

export async function api<T>(
  path: string,
  opts: { method?: string; body?: unknown } = {},
): Promise<T> {
  const res = await fetch("/api" + path, {
    method: opts.method ?? "GET",
    headers: {
      ...(opts.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e.error ?? "Hiba történt (" + res.status + ")");
  }
  return res.json() as Promise<T>;
}
