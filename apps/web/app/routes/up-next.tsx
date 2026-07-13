import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { DashboardLayout } from "../components/DashboardLayout.js";
import { MediaGrid } from "../components/MediaGrid.js";
import { authenticatedApi } from "../lib/server-api.js";
export async function loader(args:LoaderFunctionArgs){const api=await authenticatedApi(args);return{authenticated:Boolean(api),items:api?(await api.me.upNext()).items:[]}}
export default function UpNext(){const d=useLoaderData<typeof loader>();return <DashboardLayout displayName="Up Next" isAuthenticated={d.authenticated}><section className="page-header"><h2>Up Next</h2><p>Series in progress with episodes left to watch.</p></section><MediaGrid items={d.items}/></DashboardLayout>}
