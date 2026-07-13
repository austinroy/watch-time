import { ApiRequestError, createApiClient } from "@watch-time/api-client";
import { loadWebConfig } from "@watch-time/config";
import { Form, Link, redirect, useActionData } from "react-router";
import { Logo } from "../components/Logo.js";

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
    <main className="auth-page-container">
      <div style={{ width: "100%", maxWidth: "400px" }}>
        <div className="auth-header">
          <Logo className="auth-logo" />
          <h1 style={{ fontSize: "28px", fontWeight: 700, margin: "8px 0 0 0" }}>Welcome Back</h1>
          <p style={{ fontSize: "14px", color: "var(--color-on-surface-variant)", margin: "4px 0 0 0" }}>
            Log in to continue tracking your collection
          </p>
        </div>

        <Form className="auth-form" method="post" style={{ marginTop: 0 }}>
          <label>
            Email
            <input autoComplete="email" name="email" required type="email" placeholder="you@example.com" />
          </label>
          <label>
            Password
            <input autoComplete="current-password" name="password" required type="password" placeholder="••••••••" />
          </label>
          {actionData?.error ? <p className="form-error">{actionData.error}</p> : null}
          <button type="submit" style={{ width: "100%", marginTop: "8px" }}>Log In</button>
        </Form>

        <p style={{ textAlign: "center", fontSize: "14px", color: "var(--color-on-surface-variant)" }}>
          New here? <Link to="/register" style={{ fontWeight: 600 }}>Create an account</Link>
        </p>
      </div>
    </main>
  );
}

function forwardSetCookie(response: Response): Headers {
  const headers = new Headers();
  const setCookie = response.headers.get("set-cookie");
  if (setCookie) headers.set("set-cookie", setCookie);
  return headers;
}
