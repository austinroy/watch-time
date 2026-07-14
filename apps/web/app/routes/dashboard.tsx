import { Link, useLoaderData, type LoaderFunctionArgs } from "react-router";
import { DashboardLayout } from "../components/DashboardLayout.js";
import { MediaGrid } from "../components/MediaGrid.js";
import { authenticatedApi } from "../lib/server-api.js";

export async function loader(args: LoaderFunctionArgs) {
  const api = await authenticatedApi(args);
  if (!api) return { authenticated: false as const, user: null, library: [], upNext: [], history: [], stats: { mediaCount: 0, watchCount: 0, minutesWatched: 0 } };
  const [user, library, upNext, history, stats] = await Promise.all([api.me.profile(), api.me.library(), api.me.upNext(), api.me.history(), api.me.stats()]);
  return { authenticated: true as const, user, library: library.items.slice(0, 8), upNext: upNext.items.slice(0, 4), history: history.items.slice(0, 5), stats };
}

export default function Dashboard() {
  const data = useLoaderData<typeof loader>();
  const displayName = data.user?.displayName ?? "Guest";
  return <DashboardLayout displayName={displayName} isAuthenticated={data.authenticated}>
    <section className="dashboard-header-container"><div><h2>Welcome back, {displayName}</h2><p>{data.authenticated ? "Your media activity at a glance." : "Guest activity stays in this browser until you sign in."}</p></div>{!data.authenticated?<Link className="header-sign-in" to="/login"><span className="material-symbols-outlined">login</span>Sign in to sync</Link>:null}</section>
    <div className="stats-grid-small dashboard-stats"><div className="small-stat-item"><h4>Tracked</h4><p>{data.stats.mediaCount}</p></div><div className="small-stat-item"><h4>Watches</h4><p>{data.stats.watchCount}</p></div><div className="small-stat-item"><h4>Time watched</h4><p>{Math.round(data.stats.minutesWatched/60)}h</p></div></div>
    <section className="page-section"><div className="section-title-bar"><h3>Up Next</h3><Link to="/up-next">View all</Link></div><div className="activity-list">{data.upNext.map(item=><div className="activity-row" key={item.episodeId}><div><strong>{item.seriesTitle}</strong><p>S{item.seasonNumber}E{item.episodeNumber} {item.episodeTitle}</p></div></div>)}{data.upNext.length===0?<p className="empty-state">{data.authenticated?"Nothing queued. Watch an episode to start a series.":"Sign in to build an up-next queue."}</p>:null}</div></section>
    <section className="page-section"><div className="section-title-bar"><h3>Library</h3><Link to="/library">View all</Link></div><MediaGrid items={data.library} empty={data.authenticated?"Search for a title to start tracking.":"Guest watches are stored locally; sign in for a persistent library."}/></section>
    <section className="page-section"><div className="section-title-bar"><h3>Recent activity</h3><Link to="/history">History</Link></div><div className="activity-list">{data.history.map(event=><div className="activity-row" key={event.id}><span className="material-symbols-outlined">check_circle</span><div><strong>{event.title}</strong><p>{formatDate(event.watchedAt)}</p></div></div>)}</div></section>
  </DashboardLayout>;
}

const dateTimeFormatter = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
function formatDate(value: string) { return dateTimeFormatter.format(new Date(value)); }
