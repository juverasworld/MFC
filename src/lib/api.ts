import { buildMfcApiUrl } from "../../shared/apiUrls.js";
import { parseJsonBody } from "../../shared/apiResponse.js";

type ErrorPayload = {
  message?: string;
  error?: string;
};

type RequestOptions = { allowEmptyResponse?: boolean };

function asErrorPayload(value: unknown): ErrorPayload {
  if (!value || typeof value !== "object") return {};
  return value as ErrorPayload;
}

export async function requestJson<T>(input: RequestInfo | URL, init?: RequestInit, options: RequestOptions = {}): Promise<T> {
  let response: Response;
  const headers = new Headers(init?.headers);
  if (!headers.has("Accept")) headers.set("Accept", "application/json");

  try {
    response = await fetch(input, {
      ...init,
      headers,
      signal: init?.signal ?? AbortSignal.timeout(20_000),
    });
  } catch (error) {
    if (error instanceof DOMException && (error.name === "TimeoutError" || error.name === "AbortError")) {
      throw new Error("The MFC request took too long. Please try again.");
    }
    throw new Error("MFC API is unreachable. Check that the hostname in VITE_API_BASE_URL resolves and is online, then try again.");
  }

  const responseText = await response.text().catch(() => "");
  const payload = parseJsonBody(responseText);
  if (!response.ok) {
    const details = asErrorPayload(payload);
    throw new Error(details.message || details.error || "We couldn’t complete that request. Please try again.");
  }
  if (payload === null) {
    if (options.allowEmptyResponse && !responseText.trim()) return {} as T;
    throw new Error("The service returned an invalid response. Please try again.");
  }
  return payload as T;
}

export function bearerHeaders(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}` };
}

export function mfcApiUrl(path: string): string {
  return buildMfcApiUrl(import.meta.env.VITE_API_BASE_URL, path);
}

export function paymentApiUrl(path: string): string {
  const paymentBase = String(import.meta.env.VITE_PAYMENT_API_BASE_URL || "").trim().replace(/\/+$/, "");
  if (!paymentBase) return `/api/${path.replace(/^\/+/, "")}`;
  return `${paymentBase}/${path.replace(/^\/+/, "")}`;
}
