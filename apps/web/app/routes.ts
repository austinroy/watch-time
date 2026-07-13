import { index, route, type RouteConfig } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("login/*", "routes/login.tsx"),
  route("register/*", "routes/register.tsx"),
  route("dashboard", "routes/dashboard.tsx"),
  route("up-next", "routes/up-next.tsx"),
  route("library", "routes/library.tsx"),
  route("history", "routes/history.tsx"),
  route("search", "routes/search.tsx"),
  route("media/:mediaId", "routes/media.tsx"),
  route("series/:seriesId", "routes/series.tsx"),
  route("series/:seriesId/season/:seasonId", "routes/season.tsx"),
  route("import", "routes/import.tsx"),
  route("imports/:importId/review", "routes/import-review.tsx"),
  route("imports/:importId/report", "routes/import-report.tsx"),
  route("settings", "routes/settings.tsx")
] satisfies RouteConfig;
