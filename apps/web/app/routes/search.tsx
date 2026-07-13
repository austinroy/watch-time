import { Form, useLoaderData, type LoaderFunctionArgs } from "react-router";
import { DashboardLayout } from "../components/DashboardLayout.js";
import { MediaGrid } from "../components/MediaGrid.js";
import { authenticatedApi } from "../lib/server-api.js";

export async function loader(args: LoaderFunctionArgs) {
  const api = await authenticatedApi(args);
  const q = new URL(args.request.url).searchParams.get("q")?.trim() ?? "";
  return { authenticated: Boolean(api), q, items: q ? (await (api ?? (() => { throw new Error("Sign in to search the shared catalogue."); })()).catalogue.search(q)).items : [] };
}
export default function SearchPage() {
  const data = useLoaderData<typeof loader>();
  return <DashboardLayout displayName="Search" isAuthenticated={data.authenticated}>
    <section className="page-header"><h2>Search</h2><p>Find movies and series in your local catalogue and TMDb.</p></section>
    <Form className="page-search" method="get"><span className="material-symbols-outlined">search</span><input aria-label="Search titles" name="q" defaultValue={data.q} placeholder="Search titles"/><button type="submit">Search</button></Form>
    <MediaGrid items={data.items} empty={data.q ? "No matching titles found." : "Enter a title to begin."}/>
  </DashboardLayout>;
}
