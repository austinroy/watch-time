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
