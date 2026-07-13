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
    <main className="shell">
      <h1>Register</h1>
      <Form className="auth-form" method="post">
        <label>
          Display name
          <input autoComplete="name" name="displayName" required />
        </label>
        <label>
          Email
          <input autoComplete="email" name="email" required type="email" />
        </label>
        <label>
          Username
          <input autoComplete="username" name="username" />
        </label>
        <label>
          Password
          <input autoComplete="new-password" minLength={8} name="password" required type="password" />
        </label>
        {actionData?.error ? <p className="form-error">{actionData.error}</p> : null}
        <button type="submit">Create account</button>
      </Form>
      <p>
        Already have an account? <Link to="/login">Log in</Link>.
      </p>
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
