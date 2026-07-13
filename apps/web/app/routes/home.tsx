import { Link } from "react-router";
import { productName } from "@watch-time/ui";
import { Logo } from "../components/Logo.js";

export function meta() {
  return [{ title: productName }];
}

export default function Home() {
  return (
    <main className="shell" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "90vh" }}>
      <section className="hero" style={{ textAlign: "center", justifyItems: "center" }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: "16px" }}>
          <Logo style={{ width: "80px", height: "80px", color: "var(--color-primary)" }} />
        </div>
        <p className="eyebrow">Self-hosted media tracking</p>
        <h1 className="text-gradient" style={{ fontSize: "56px", lineHeight: "1.1", fontWeight: 900, marginBottom: "24px" }}>
          {productName}
        </h1>
        <p style={{ maxWidth: "600px", margin: "0 auto 32px auto", fontSize: "18px", color: "var(--color-on-surface-variant)" }}>
          Track series, movies, watch history, ratings, and TV Time imports through one beautiful,
          self-hosted dashboard.
        </p>
        <div className="actions" style={{ justifyContent: "center" }}>
          <Link to="/login" className="primary-action">
            <span className="material-symbols-outlined">login</span>
            <span>Sign in</span>
          </Link>
          <Link to="/dashboard" style={{ boxShadow: "0 4px 14px rgba(99, 102, 241, 0.4)" }}>Continue as Guest</Link>
          <Link to="/register">Register Profile</Link>
          <Link to="/import">Import Data</Link>
        </div>
      </section>
    </main>
  );
}
