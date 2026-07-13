import type { HealthResponse } from "@watch-time/contracts";

export type ApiClientOptions = {
  baseUrl: string;
  accessToken?: string;
  fetchImpl?: typeof fetch;
};

export class ApiRequestError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

export type AuthUser = {
  id: string;
  email: string | null;
  username: string | null;
  displayName: string;
  role: string;
  status: string;
};

export function createApiClient(options: ApiClientOptions) {
  const fetchImpl = options.fetchImpl ?? fetch;

  async function requestWithResponse<T>(
    path: string,
    init?: RequestInit
  ): Promise<{ data: T; response: Response }> {
    const response = await fetchImpl(new URL(path, options.baseUrl), {
      ...init,
      headers: {
        "content-type": "application/json",
        ...(options.accessToken ? { authorization: `Bearer ${options.accessToken}` } : {}),
        ...init?.headers
      }
    });

    if (!response.ok) {
      throw new ApiRequestError(`API request failed: ${response.status}`, response.status);
    }

    return {
      data: (await response.json()) as T,
      response
    };
  }

  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const { data } = await requestWithResponse<T>(path, init);
    return data;
  }

  return {
    health: {
      live: () => request<HealthResponse>("/health/live"),
      ready: () => request<HealthResponse>("/health/ready")
    },
    me: {
      profile: () => request<AuthUser>("/v1/me")
    }
  };
}
