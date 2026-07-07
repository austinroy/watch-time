import { createApiClient } from "@watch-time/api-client";
import { loadWebConfig } from "@watch-time/config";

export async function loader() {
  const config = loadWebConfig();
  const api = createApiClient({
    baseUrl: config.API_URL
  });

  return api.me.profile();
}

export default function Dashboard({
  loaderData
}: {
  loaderData: Awaited<ReturnType<typeof loader>>;
}) {
  return (
    <main className="shell">
      <h1>Dashboard</h1>
      <p>Signed in as {loaderData.displayName}.</p>
    </main>
  );
}
