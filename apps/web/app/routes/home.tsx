import { Link, redirect } from "react-router";
import { productName } from "@watch-time/ui";
import { ApiRequestError, createApiClient } from "@watch-time/api-client";
import { loadWebConfig } from "@watch-time/config";

export function meta() {
  return [{ title: productName }];
}

export async function loader({ request }: { request: Request }) {
  const config = loadWebConfig();
  const api = createApiClient({
    baseUrl: config.API_URL,
    cookieHeader: request.headers.get("cookie")
  });

  try {
    await api.me.profile();
    return redirect("/dashboard");
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401) {
      return null;
    }
    throw error;
  }
}

export default function Home() {
  return (
    <main className="shell">
      <section className="hero">
        <p className="eyebrow">Self-hosted media tracking</p>
        <h1>{productName}</h1>
        <p>
          Track series, movies, watch history, ratings, and future TV Time imports through one
          canonical API.
        </p>
        <div className="actions">
          <Link to="/dashboard">Open dashboard</Link>
          <Link to="/register">Register</Link>
          <Link to="/import">Import</Link>
        </div>
      </section>
    </main>
  );
}
