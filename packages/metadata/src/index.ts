export type SearchInput = {
  query: string;
  mediaType?: "movie" | "series";
};

export type SearchResult = {
  source: string;
  externalId: string;
  mediaType: "movie" | "series";
  title: string;
  releaseYear?: number;
};

export interface MetadataProvider {
  search(input: SearchInput): Promise<SearchResult[]>;
  getMovie(externalId: string): Promise<unknown>;
  getSeries(externalId: string): Promise<unknown>;
  getSeason(seriesExternalId: string, seasonNumber: number): Promise<unknown>;
  findByExternalId(input: { source: string; externalId: string }): Promise<SearchResult | null>;
}

type TmdbSearchItem = {
  id: number;
  media_type?: "movie" | "tv" | "person";
  title?: string;
  name?: string;
  release_date?: string;
  first_air_date?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  original_language?: string;
};

export type TmdbSearchResult = SearchResult & {
  overview: string | null;
  posterPath: string | null;
  backdropPath: string | null;
  originalLanguage: string | null;
};

export class TmdbMetadataProvider implements MetadataProvider {
  constructor(
    private readonly token: string,
    private readonly fetchImpl: typeof fetch = fetch
  ) {}

  async search(input: SearchInput): Promise<TmdbSearchResult[]> {
    const endpoint = input.mediaType === "movie" ? "search/movie" : input.mediaType === "series" ? "search/tv" : "search/multi";
    const response = await this.call<{ results: TmdbSearchItem[] }>(endpoint, { query: input.query, include_adult: "false" });
    return response.results.flatMap((item) => {
      const mediaType = item.media_type === "tv" || (!item.media_type && item.name) ? "series" : item.media_type === "movie" || (!item.media_type && item.title) ? "movie" : null;
      if (!mediaType) return [];
      const date = mediaType === "movie" ? item.release_date : item.first_air_date;
      return [{
        source: "tmdb",
        externalId: String(item.id),
        mediaType,
        title: item.title ?? item.name ?? "Untitled",
        releaseYear: date ? Number(date.slice(0, 4)) || undefined : undefined,
        overview: item.overview ?? null,
        posterPath: item.poster_path ?? null,
        backdropPath: item.backdrop_path ?? null,
        originalLanguage: item.original_language ?? null
      }];
    });
  }

  getMovie(externalId: string) { return this.call(`movie/${externalId}`); }
  getSeries(externalId: string) { return this.call(`tv/${externalId}`); }
  getSeason(seriesExternalId: string, seasonNumber: number) { return this.call(`tv/${seriesExternalId}/season/${seasonNumber}`); }
  async findByExternalId(input: { source: string; externalId: string }): Promise<SearchResult | null> {
    if (input.source !== "imdb") return null;
    const response = await this.call<{ movie_results: TmdbSearchItem[]; tv_results: TmdbSearchItem[] }>(`find/${input.externalId}`, { external_source: "imdb_id" });
    const item = response.movie_results[0] ?? response.tv_results[0];
    if (!item) return null;
    return { source: "tmdb", externalId: String(item.id), mediaType: item.title ? "movie" : "series", title: item.title ?? item.name ?? "Untitled" };
  }

  private async call<T = unknown>(path: string, query: Record<string, string> = {}): Promise<T> {
    const url = new URL(path, "https://api.themoviedb.org/3/");
    Object.entries({ language: "en-US", ...query }).forEach(([key, value]) => url.searchParams.set(key, value));
    const response = await this.fetchImpl(url, { headers: { authorization: `Bearer ${this.token}`, accept: "application/json" } });
    if (!response.ok) throw new Error(`TMDb request failed: ${response.status}`);
    return await response.json() as T;
  }
}
