import { type ZodType } from "zod";

export interface ApiMeta {
  page?: number;
  per_page?: number;
  total?: number;
  has_more?: boolean;
}

export interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message_id: string;
    message_en: string;
    fields?: Record<string, string>;
  };
  meta?: ApiMeta;
}

export class ApiClientError extends Error {
  readonly code: string;
  readonly status: number;
  readonly fields?: Record<string, string>;

  constructor(status: number, code: string, message: string, fields?: Record<string, string>) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>;
}

type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler = () => {
  if (typeof window !== "undefined") {
    const pathname = window.location.pathname;
    const isPublicPath =
      pathname === "/" ||
      pathname.startsWith("/checkout") ||
      pathname.startsWith("/login") ||
      pathname.startsWith("/signup") ||
      pathname.startsWith("/forgot-password") ||
      pathname.startsWith("/auth/");
    if (!isPublicPath) {
      const current = pathname + window.location.search;
      window.location.href = `/login?redirect=${encodeURIComponent(current)}`;
    }
  }
};

export function setUnauthorizedHandler(handler: UnauthorizedHandler): void {
  onUnauthorized = handler;
}

export async function apiClient<T>(
  endpoint: string,
  options: RequestOptions = {},
  schema?: ZodType<T>
): Promise<{ data: T; meta?: ApiMeta }> {
  const { params, headers, ...customConfig } = options;

  let url = endpoint;
  if (params) {
    const searchParams = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined) {
        searchParams.append(key, String(value));
      }
    }
    const query = searchParams.toString();
    if (query) {
      url += (url.includes("?") ? "&" : "?") + query;
    }
  }

  const defaultHeaders: Record<string, string> = {
    "X-Requested-With": "app",
  };

  if (typeof FormData === "undefined" || !(customConfig.body instanceof FormData)) {
    defaultHeaders["Content-Type"] = "application/json";
  }

  const config: RequestInit = {
    method: "GET",
    credentials: "same-origin",
    headers: {
      ...defaultHeaders,
      ...headers,
    },
    ...customConfig,
  };

  let response: Response;
  try {
    response = await fetch(url, config);
  } catch (err) {
    throw new ApiClientError(
      0,
      "NETWORK_ERROR",
      err instanceof Error ? err.message : "Koneksi jaringan gagal. Periksa koneksi Anda."
    );
  }

  if (response.status === 401) {
    onUnauthorized();
    throw new ApiClientError(401, "UNAUTHORIZED", "Sesi Anda telah berakhir. Silakan login kembali.");
  }

  if (response.status === 204) {
    return { data: undefined as unknown as T };
  }

  let body: ApiEnvelope<T>;
  try {
    body = await response.json();
  } catch {
    throw new ApiClientError(
      response.status,
      "INVALID_RESPONSE",
      "Format respons server tidak valid."
    );
  }

  if (!body.success) {
    const errPayload = body.error;
    throw new ApiClientError(
      response.status,
      errPayload?.code || "API_ERROR",
      errPayload?.message_id || errPayload?.message_en || "Terjadi kesalahan pada permintaan Anda.",
      errPayload?.fields
    );
  }

  const rawData = body.data as T;
  if (schema) {
    const parsed = schema.safeParse(rawData);
    if (!parsed.success) {
      throw new ApiClientError(
        response.status,
        "SCHEMA_VALIDATION_ERROR",
        "Validasi tipe respons data gagal."
      );
    }
    return { data: parsed.data, meta: body.meta };
  }

  return { data: rawData, meta: body.meta };
}
