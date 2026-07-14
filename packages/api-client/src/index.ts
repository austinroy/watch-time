import type { HealthResponse, ImportJob, MediaSummary, UpNextEpisode, WatchEvent } from "@watch-time/contracts";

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
      profile: () => request<AuthUser>("/v1/me"),
      library: () => request<{ items: MediaSummary[] }>("/v1/me/library"),
      upNext: () => request<{ items: UpNextEpisode[] }>("/v1/me/up-next"),
      history: () => request<{ items: WatchEvent[] }>("/v1/me/history"),
      stats: () => request<{ mediaCount: number; watchCount: number; minutesWatched: number }>("/v1/me/stats"),
      createExport: () => request<{ id: string; status: string }>("/v1/me/exports", { method: "POST" }),
      export: (id: string) => request<{ id: string; status: string; payload: unknown }>(`/v1/me/exports/${id}`)
    },
    catalogue: {
      search: (query: string) => request<{ items: MediaSummary[] }>(`/v1/search?q=${encodeURIComponent(query)}`),
      media: (id: string) => request<MediaSummary & Record<string, unknown>>(`/v1/media/${id}`),
      series: (id: string) => request<Record<string, unknown>>(`/v1/series/${id}`),
      season: (id: string) => request<Record<string, unknown>>(`/v1/seasons/${id}`)
    },
    tracking: {
      watchEpisode: (id: string, watchedAt = new Date().toISOString()) => request<WatchEvent>(`/v1/episodes/${id}/watches`, { method: "POST", body: JSON.stringify({ watchedAt }) }),
      watchMovie: (id: string, watchedAt = new Date().toISOString()) => request<WatchEvent>(`/v1/movies/${id}/watches`, { method: "POST", body: JSON.stringify({ watchedAt }) }),
      deleteWatch: (id: string) => request<void>(`/v1/watch-events/${id}`, { method: "DELETE" }),
      setState: (id: string, status: string) => request<{ status: string }>(`/v1/media/${id}/state`, { method: "PUT", body: JSON.stringify({ status }) }),
      clearState: (id: string) => request<void>(`/v1/media/${id}/state`, { method: "DELETE" }),
      setWatchlist: (id: string, enabled: boolean) => request<void>(`/v1/media/${id}/watchlist`, { method: enabled ? "PUT" : "DELETE" }),
      setRating: (id: string, rating: number | null) => request<void>(`/v1/media/${id}/rating`, rating == null ? { method: "DELETE" } : { method: "PUT", body: JSON.stringify({ rating }) })
    },
    imports: {
      list: () => request<{ items: ImportJob[] }>("/v1/imports"),
      create: (input: { filename: string; records: unknown[] }) => request<{ id: string; status: string }>("/v1/imports", { method: "POST", body: JSON.stringify(input) }),
      get: (id: string) => request<ImportJob>(`/v1/imports/${id}`),
      records: (id: string) => request<{ items: Array<Record<string, unknown>> }>(`/v1/imports/${id}/records`),
      issues: (id: string) => request<{ items: Array<Record<string, unknown>> }>(`/v1/imports/${id}/issues`),
      resolve: (importId: string, recordId: string, entityType: string, entityId: string) => request(`/v1/imports/${importId}/records/${recordId}/resolution`, { method: "PUT", body: JSON.stringify({ entityType, entityId }) }),
      skip: (importId: string, recordIds: string[]) => request<{ resolvedRecords: number }>(`/v1/imports/${importId}/bulk-resolution`, { method: "POST", body: JSON.stringify({ recordIds, resolution: "skip" }) }),
      commit: (id: string) => request<{ status: string; importedRecords: number }>(`/v1/imports/${id}/commit`, { method: "POST" }),
      remove: (id: string) => request<void>(`/v1/imports/${id}`, { method: "DELETE" })
    }
  };
}
