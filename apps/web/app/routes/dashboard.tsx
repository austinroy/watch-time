import { createApiClient } from "@watch-time/api-client";

export async function loader() {
  const api = createApiClient({
    baseUrl: process.env.API_URL ?? "http://localhost:4000"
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
