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
    const { response } = await api.auth.register({
      email: String(formData.get("email") ?? ""),
      username: optionalString(formData.get("username")),
      displayName: String(formData.get("displayName") ?? ""),
      password: String(formData.get("password") ?? "")
    });

    throw redirect("/dashboard", {
      headers: forwardSetCookie(response)
    });
  } catch (error) {
    if (error instanceof Response) throw error;
    if (error instanceof ApiRequestError && error.status === 409) {
      return { error: "An account already exists for that email address." };
    }

    throw error;
  }
}

export default function Register() {
  const actionData = useActionData<typeof action>();

  return (
    <main className="auth-page-container">
      <div style={{ width: "100%", maxWidth: "400px" }}>
        <div className="auth-header">
          <Logo className="auth-logo" />
          <h1 style={{ fontSize: "28px", fontWeight: 700, margin: "8px 0 0 0" }}>Create Profile</h1>
          <p style={{ fontSize: "14px", color: "var(--color-on-surface-variant)", margin: "4px 0 0 0" }}>
            Start tracking your media, ratings, and stats
          </p>
        </div>

        <Form className="auth-form" method="post" style={{ marginTop: 0 }}>
          <label>
            Display Name
            <input autoComplete="name" name="displayName" required placeholder="John Doe" />
          </label>
          <label>
            Email
            <input autoComplete="email" name="email" required type="email" placeholder="you@example.com" />
          </label>
          <label>
            Username (Optional)
            <input autoComplete="username" name="username" placeholder="johndoe" />
          </label>
          <label>
            Password
            <input autoComplete="new-password" minLength={8} name="password" required type="password" placeholder="••••••••" />
          </label>
          {actionData?.error ? <p className="form-error">{actionData.error}</p> : null}
          <button type="submit" style={{ width: "100%", marginTop: "8px" }}>Create Account</button>
        </Form>

        <p style={{ textAlign: "center", fontSize: "14px", color: "var(--color-on-surface-variant)" }}>
          Already have an account? <Link to="/login" style={{ fontWeight: 600 }}>Log in</Link>
        </p>
      </div>
    </main>
  );
}

function optionalString(value: FormDataEntryValue | null): string | undefined {
  const text = String(value ?? "").trim();
  return text === "" ? undefined : text;
}

function forwardSetCookie(response: Response): Headers {
  const headers = new Headers();
  const setCookie = response.headers.get("set-cookie");
  if (setCookie) headers.set("set-cookie", setCookie);
  return headers;
}
