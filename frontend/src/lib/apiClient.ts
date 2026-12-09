export interface ApiError {
  message: string;
  status: number;
  details?: unknown;
}

export interface ApiResponse<T> {
  ok: boolean;
  data?: T;
  error?: ApiError;
  status: number;
}

interface ApiClientOptions {
  path: string;
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  token?: string | null;
  data?: unknown;
}

export default async function apiClient<T = unknown>({
  path,
  method = 'GET',
  token,
  data,
}: ApiClientOptions): Promise<ApiResponse<T>> {
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL;
  if (!backendUrl) {
    return {
      ok: false,
      status: 0,
      error: { message: 'Backend URL (NEXT_PUBLIC_BACKEND_URL) is not configured.', status: 0 },
    };
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${backendUrl}${path}`, {
      method,
      headers,
      body: data !== undefined ? JSON.stringify(data) : undefined,
    });

    const status = response.status;

    if (status === 204) {
      return { ok: true, status };
    }

    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      body = null;
    }

    if (!response.ok) {
      const detail = (body as { detail?: unknown })?.detail;
      const message =
        typeof detail === 'string'
          ? detail
          : Array.isArray(detail) && detail.length > 0 && typeof detail[0]?.msg === 'string'
          ? detail[0].msg
          : `Request failed with status ${status}`;

      return {
        ok: false,
        status,
        error: { message, status, details: detail },
      };
    }

    return { ok: true, status, data: body as T };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error: {
        message: err instanceof Error ? err.message : 'Network error',
        status: 0,
      },
    };
  }
}
