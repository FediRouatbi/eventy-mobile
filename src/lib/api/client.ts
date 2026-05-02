import { env } from "@/lib/env/config";

type RequestInitOptions = Omit<RequestInit, "body" | "headers"> & {
  body?: unknown;
  headers?: HeadersInit;
  accessToken?: string;
  timeoutMs?: number;
};

const DEFAULT_API_TIMEOUT_MS = 12_000;

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export async function apiRequest<T>(path: string, options: RequestInitOptions = {}): Promise<T> {
  const headers = new Headers(options.headers);
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? DEFAULT_API_TIMEOUT_MS;
  const timeoutHandle = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  if (!headers.has("Content-Type") && options.body != null) {
    headers.set("Content-Type", "application/json");
  }

  if (options.accessToken) {
    headers.set("Authorization", `Bearer ${options.accessToken}`);
  }

  let response: Response;
  try {
    response = await fetch(`${env.apiBaseUrl}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
      body: options.body == null ? undefined : JSON.stringify(options.body)
    });
  } catch (error) {
    if (controller.signal.aborted) {
      throw new ApiError("Request timed out. Please check your connection and API server.", 408);
    }
    throw error;
  } finally {
    clearTimeout(timeoutHandle);
  }

  if (!response.ok) {
    let details: unknown;
    let message = "API request failed";

    try {
      details = await response.json();
      if (
        details &&
        typeof details === "object" &&
        "message" in details &&
        typeof (details as { message?: unknown }).message === "string"
      ) {
        message = (details as { message: string }).message;
      }
    } catch {
      details = await response.text();
      if (typeof details === "string" && details.trim().length > 0) {
        message = details;
      }
    }

    throw new ApiError(message, response.status, details);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
