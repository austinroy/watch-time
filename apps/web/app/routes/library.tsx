import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { DashboardLayout } from "../components/DashboardLayout.js";
import { MediaGrid } from "../components/MediaGrid.js";
import { authenticatedApi } from "../lib/server-api.js";
export async function loader(args: LoaderFunctionArgs) { const api=await authenticatedApi(args); return { authenticated:Boolean(api), items:api?(await api.me.library()).items:[] }; }
export default function Library(){const d=useLoaderData<typeof loader>();return <DashboardLayout displayName="Library" isAuthenticated={d.authenticated}><section className="page-header"><h2>Library</h2><p>Your watched, rated, saved, and tracked media.</p></section><MediaGrid items={d.items} empty="Your library is empty. Search for something to track."/></DashboardLayout>}
