import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { DashboardLayout } from "../components/DashboardLayout.js";
import { authenticatedApi } from "../lib/server-api.js";
export async function loader(args:LoaderFunctionArgs){const api=await authenticatedApi(args);return{authenticated:Boolean(api),items:api?(await api.me.history()).items:[]}}
const dateTimeFormatter=new Intl.DateTimeFormat("en-US",{dateStyle:"medium",timeStyle:"short",timeZone:"UTC"});
export default function History(){const d=useLoaderData<typeof loader>();return <DashboardLayout displayName="History" isAuthenticated={d.authenticated}><section className="page-header"><h2>Watch History</h2><p>Every recorded watch, newest first.</p></section><div className="activity-list">{d.items.length?d.items.map(x=><div className="activity-row" key={x.id}><span className="material-symbols-outlined">check_circle</span><div><strong>{x.title}</strong><p>{dateTimeFormatter.format(new Date(x.watchedAt))}</p></div></div>):<div className="empty-state"><p>No watches recorded yet.</p></div>}</div></DashboardLayout>}
