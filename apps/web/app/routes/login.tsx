import { SignIn } from "@clerk/react-router";

export default function Login() {
  return (
    <main className="auth-page-container">
      <SignIn routing="path" path="/login" signUpUrl="/register" fallbackRedirectUrl="/dashboard" />
    </main>
  );
}
