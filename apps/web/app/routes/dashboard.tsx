import { ApiRequestError, createApiClient } from "@watch-time/api-client";
import { loadWebConfig } from "@watch-time/config";
import { Form, redirect } from "react-router";

export async function loader({ request }: { request: Request }) {
  const config = loadWebConfig();
  const api = createApiClient({
    baseUrl: config.API_URL,
    cookieHeader: request.headers.get("cookie")
  });

  try {
    return await api.me.profile();
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401) {
      throw redirect("/login");
    }

    throw error;
  }
}

export async function action({ request }: { request: Request }) {
  const config = loadWebConfig();
  const api = createApiClient({
    baseUrl: config.API_URL,
    cookieHeader: request.headers.get("cookie")
  });
  const { response } = await api.auth.logout();

  throw redirect("/login", {
    headers: forwardSetCookie(response)
  });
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
      <Form method="post">
        <button type="submit">Log out</button>
      </Form>
    </main>
  );
}

function forwardSetCookie(response: Response): Headers {
  const headers = new Headers();
  const setCookie = response.headers.get("set-cookie");
  if (setCookie) headers.set("set-cookie", setCookie);
  return headers;
}
