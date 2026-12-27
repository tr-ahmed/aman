import type { ApiQueryParams, ApiResponse } from "@/types/api";

export const API_CONFIG = {
  baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://localhost:7001/api/v1",
  useMock: (process.env.NEXT_PUBLIC_USE_MOCK ?? "true") !== "false",
};

const TOKEN_STORAGE_KEY = "alaman_his_jwt_token";

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setAuthToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (token) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

function buildQueryString(params?: ApiQueryParams): string {
  if (!params) return "";
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, String(value));
    }
  });
  const qs = searchParams.toString();
  return qs ? `?${qs}` : "";
}

export class HttpApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(message: string, status: number, errors?: Record<string, string[]>) {
    super(message);
    this.name = "HttpApiError";
    this.status = status;
    this.errors = errors;
  }
}

async function request<T>(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  endpoint: string,
  options?: { body?: unknown; params?: ApiQueryParams; signal?: AbortSignal }
): Promise<ApiResponse<T>> {
  const token = getAuthToken();
  const url = `${API_CONFIG.baseUrl}${endpoint}${buildQueryString(options?.params)}`;

  const res = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
    signal: options?.signal,
  });

  const payload = (await res.json().catch(() => null)) as ApiResponse<T> | null;

  if (!res.ok) {
    if (res.status === 401 && typeof window !== "undefined") {
      setAuthToken(null);
      try {
        window.sessionStorage.removeItem("aman_his_auth");
        window.localStorage.removeItem("aman_his_auth");
      } catch {
        // ignore
      }
      if (!window.location.pathname.startsWith("/login")) {
        window.dispatchEvent(new CustomEvent("aman-his-unauthorized"));
      }
    }
    throw new HttpApiError(
      payload?.message ?? `API Error (${res.status})`,
      res.status,
      payload?.errors
    );
  }

  if (payload && typeof payload === "object" && "data" in payload) {
    return payload;
  }

  return { success: true, data: payload as T };
}

export const httpClient = {
  get: <T>(endpoint: string, params?: ApiQueryParams) =>
    request<T>("GET", endpoint, { params }),
  post: <T>(endpoint: string, body?: unknown) =>
    request<T>("POST", endpoint, { body }),
  put: <T>(endpoint: string, body?: unknown) =>
    request<T>("PUT", endpoint, { body }),
  patch: <T>(endpoint: string, body?: unknown) =>
    request<T>("PATCH", endpoint, { body }),
  delete: <T>(endpoint: string) => request<T>("DELETE", endpoint),
};
