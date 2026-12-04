/** Browser-side JSON fetch with readable error messages from our API format. */
export async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new Error("Network error — check your connection and try again.");
  }
  const body = (await res.json().catch(() => null)) as (T & { error?: string; details?: string[] }) | null;
  if (!res.ok) {
    const details = body?.details?.length ? ` ${body.details.join("; ")}` : "";
    throw new Error(`${body?.error ?? `Request failed (HTTP ${res.status}).`}${details}`);
  }
  if (body === null) throw new Error("The server returned an empty response.");
  return body;
}

export function postJson<T>(url: string, data: unknown, init?: RequestInit): Promise<T> {
  return fetchJson<T>(url, { ...init, method: "POST", body: JSON.stringify(data) });
}

export function qs(params: Record<string, string | number | undefined | null>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}
