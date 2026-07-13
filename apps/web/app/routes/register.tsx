import { SignUp } from "@clerk/react-router";

export default function Register() {
  return (
    <main className="auth-page-container">
      <SignUp routing="path" path="/register" signInUrl="/login" fallbackRedirectUrl="/dashboard" />
    </main>
  );
}
