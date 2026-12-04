import { NextResponse } from "next/server";
import type { z } from "zod";
import { formatZodError } from "./validation";

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: string[],
  ) {
    super(message);
  }
}

export function jsonError(status: number, error: string, details?: string[]) {
  return NextResponse.json(details?.length ? { error, details } : { error }, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export function parseQuery<T extends z.ZodType>(schema: T, url: string): z.output<T> {
  const params = Object.fromEntries(new URL(url).searchParams.entries());
  const result = schema.safeParse(params);
  if (!result.success) throw new HttpError(400, "Invalid query parameters.", formatZodError(result.error));
  return result.data;
}

export async function parseBody<T extends z.ZodType>(schema: T, req: Request): Promise<z.output<T>> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new HttpError(400, "Request body must be valid JSON.");
  }
  const result = schema.safeParse(raw);
  if (!result.success) throw new HttpError(422, "Validation failed.", formatZodError(result.error));
  return result.data;
}

/** Wraps a route handler with consistent error responses. */
export async function handle(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpError) return jsonError(err.status, err.message, err.details);
    console.error("[api] unexpected error:", err instanceof Error ? err.message : err);
    return jsonError(500, "Something went wrong while processing the request.");
  }
}
