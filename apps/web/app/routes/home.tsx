import { Link } from "react-router";
import { productName } from "@watch-time/ui";

export function meta() {
  return [{ title: productName }];
}

export default function Home() {
  return (
    <main className="shell">
      <section className="hero">
        <p className="eyebrow">Self-hosted media tracking</p>
        <h1>{productName}</h1>
        <p>
          Track series, movies, watch history, ratings, and future TV Time imports through one
          canonical API.
        </p>
        <div className="actions">
          <Link to="/dashboard">Open dashboard</Link>
          <Link to="/register">Register</Link>
          <Link to="/import">Import</Link>
        </div>
      </section>
    </main>
  );
}
