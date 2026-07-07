import type { HealthResponse } from "@watch-time/contracts";

export type ApiClientOptions = {
  baseUrl: string;
  accessToken?: string;
  fetchImpl?: typeof fetch;
};

export function createApiClient(options: ApiClientOptions) {
  const fetchImpl = options.fetchImpl ?? fetch;

  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetchImpl(new URL(path, options.baseUrl), {
      ...init,
      headers: {
        "content-type": "application/json",
        ...(options.accessToken ? { authorization: `Bearer ${options.accessToken}` } : {}),
        ...init?.headers
      }
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status}`);
    }

    return response.json() as Promise<T>;
  }

  return {
    health: {
      live: () => request<HealthResponse>("/health/live"),
      ready: () => request<HealthResponse>("/health/ready")
    },
    me: {
      profile: () => request<{ id: string; displayName: string }>("/v1/me")
    }
  };
}
