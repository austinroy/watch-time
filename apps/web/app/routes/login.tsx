import { ApiRequestError, createApiClient } from "@watch-time/api-client";
import { loadWebConfig } from "@watch-time/config";
import { Form, Link, redirect, useActionData } from "react-router";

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

export async function action({ request }: { request: Request }) {
  const formData = await request.formData();
  const config = loadWebConfig();
  const api = createApiClient({ baseUrl: config.API_URL });

  try {
    const { response } = await api.auth.login({
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? "")
    });

    throw redirect("/dashboard", {
      headers: forwardSetCookie(response)
    });
  } catch (error) {
    if (error instanceof Response) throw error;
    if (error instanceof ApiRequestError && error.status === 401) {
      return { error: "The email or password is incorrect." };
    }

    throw error;
  }
}

export default function Login() {
  const actionData = useActionData<typeof action>();

  return (
    <main className="shell">
      <h1>Login</h1>
      <Form className="auth-form" method="post">
        <label>
          Email
          <input autoComplete="email" name="email" required type="email" />
        </label>
        <label>
          Password
          <input autoComplete="current-password" name="password" required type="password" />
        </label>
        {actionData?.error ? <p className="form-error">{actionData.error}</p> : null}
        <button type="submit">Log in</button>
      </Form>
      <p>
        New here? <Link to="/register">Create an account</Link>.
      </p>
    </main>
  );
}

function forwardSetCookie(response: Response): Headers {
  const headers = new Headers();
  const setCookie = response.headers.get("set-cookie");
  if (setCookie) headers.set("set-cookie", setCookie);
  return headers;
}
