import { ApiRequestError, createApiClient } from "@watch-time/api-client";
import { loadWebConfig } from "@watch-time/config";
import { redirect } from "react-router";
import { useEffect, useState } from "react";
import { DashboardLayout } from "../components/DashboardLayout.js";
import { defaultGuestData, readGuestData, writeGuestData } from "../lib/guest-storage.js";

export async function loader({ request }: { request: Request }) {
  const config = loadWebConfig();
  const api = createApiClient({
    baseUrl: config.API_URL,
    cookieHeader: request.headers.get("cookie")
  });

  try {
    return { authenticated: true as const, user: await api.me.profile() };
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401) {
      return { authenticated: false as const, user: null };
    }
    throw error;
  }
}

export async function action({ request }: { request: Request }) {
  const config = loadWebConfig();
  const api = createApiClient({
    baseUrl: config.API_URL,
    cookieHeader: request.headers.get("cookie")
  });
  const { response } = await api.auth.logout();

  throw redirect("/login", {
    headers: forwardSetCookie(response)
  });
}

export default function Dashboard({
  loaderData
}: {
  loaderData: Awaited<ReturnType<typeof loader>>;
}) {
  const [guestData, setGuestData] = useState(defaultGuestData);

  useEffect(() => {
    if (!loaderData.authenticated) setGuestData(readGuestData(window.localStorage));
  }, [loaderData.authenticated]);

  const displayName = loaderData.user?.displayName ?? guestData.displayName;
  const watchedCount = loaderData.authenticated ? 0 : guestData.watchedEpisodeIds.length;

  function markGuestEpisodeWatched(episodeId: string) {
    if (loaderData.authenticated) {
      alert("Account-backed watch updates are coming soon.");
      return;
    }

    setGuestData((current) => {
      if (current.watchedEpisodeIds.includes(episodeId)) return current;
      const next = {
        ...current,
        watchedEpisodeIds: [...current.watchedEpisodeIds, episodeId]
      };
      writeGuestData(window.localStorage, next);
      return next;
    });
  }

  return (
    <DashboardLayout displayName={displayName} isAuthenticated={loaderData.authenticated}>
      {/* Welcome Header */}
      <section className="dashboard-header-container">
        <div>
          <h2>Welcome back, {displayName}</h2>
          <p>{12 - watchedCount} unwatched episodes in your queue.</p>
        </div>
        <div className="bento-stats-container">
          <div className="bento-stat-card">
            <p className="stat-label">Total Time</p>
            <p className="stat-num tertiary">342h</p>
          </div>
          <div className="bento-stat-card">
            <p className="stat-label">Completed</p>
            <p className="stat-num primary">{84 + watchedCount} Series</p>
          </div>
        </div>
      </section>

      {/* Up Next Section */}
      <section style={{ marginBottom: "32px" }}>
        <div className="section-title-bar">
          <h3 className="section-title">
            <span className="material-symbols-outlined" style={{ color: "var(--color-primary)" }}>skip_next</span>
            <span>Up Next</span>
          </h3>
          <button type="button" className="section-action-btn">View All</button>
        </div>
        
        <div className="horizontal-scroll-container">
          {/* Card 1 */}
          <div className="horizontal-card">
            <div className="card-media">
              <div
                className="card-media-bg"
                style={{
                  backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuBrtJLuB3IkXwi-X9cpac2A4uPy6KeFSugZzCjMQXyBCd_Gdpg_yUZd3esW9AZuHq_GjgxFJnwKvEEwcbK6MFa7BHzKoSBFtXLAPU0q8xzWCWtXC81KLh0bQr5zUSfXtq_fQeWlS7zLC49E6PGbTvgbfE_8PF4PEd3AfmQGcTn8bEbwJWGZyo3kPHOu1MiZC1OGW3qBEuVT8l7J7XxzEmNumTfiZY3QO-0f-QpaBrJphhHarbDAFjCOlGdCHAap3SXcbcEPUX_isKkj')"
                }}
              />
              <div className="card-overlay-gradient" />
              <div className="card-rating-badge">9.2</div>
            </div>
            <div className="card-body">
              <p className="card-eyebrow">S03E04 • The Construct</p>
              <h4 className="card-title">Neon Nexus</h4>
              <button type="button"
                className="card-btn"
                disabled={!loaderData.authenticated && guestData.watchedEpisodeIds.includes("neon-nexus-s03e04")}
                onClick={() => markGuestEpisodeWatched("neon-nexus-s03e04")}
              >
                <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>check</span>
                <span>{!loaderData.authenticated && guestData.watchedEpisodeIds.includes("neon-nexus-s03e04") ? "Watched" : "Mark Watched"}</span>
              </button>
            </div>
          </div>

          {/* Card 2 */}
          <div className="horizontal-card">
            <div className="card-media">
              <div
                className="card-media-bg"
                style={{
                  backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuCvKAljqhTsJb4mPPdUtyevn24H5agsFk3WtSyQHVlaOklWBM85OG7tu7ko1KzM4g554rZMyaDlFFlwUzO0byrvAiyrnF0J9YOnU4Xr2oVO3AQyBeZcQ9lEApMRxkZ_jltIV8BwwPyU5_PaALqCODhkRTvG0kBhtyavI00e_LWvlfkvpQ_MpbtHDNAGPTMCpbcUf7qzgyFElRVznUcbvAXrGLSuY4QR5W7sua6Od2dKsvEP5hSDr4-9rUmT0F2VdMMWT4kSMbSbAiC0')"
                }}
              />
              <div className="card-overlay-gradient" />
              <div className="card-rating-badge">8.8</div>
            </div>
            <div className="card-body">
              <p className="card-eyebrow">S01E08 • The Fall</p>
              <h4 className="card-title">Crown of Ash</h4>
              <button type="button"
                className="card-btn"
                disabled={!loaderData.authenticated && guestData.watchedEpisodeIds.includes("crown-of-ash-s01e08")}
                onClick={() => markGuestEpisodeWatched("crown-of-ash-s01e08")}
              >
                <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>check</span>
                <span>{!loaderData.authenticated && guestData.watchedEpisodeIds.includes("crown-of-ash-s01e08") ? "Watched" : "Mark Watched"}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Grid for lower columns */}
      <div className="dashboard-columns-grid">
        {/* Continue Watching */}
        <section className="column-section">
          <h3 className="column-section-title">
            <span className="material-symbols-outlined" style={{ color: "var(--color-secondary)" }}>play_arrow</span>
            <span>Continue Watching</span>
          </h3>
          
          <div className="progress-items-list">
            <div
              className="progress-item-card"
              role="button"
              tabIndex={0}
              onClick={() => alert("Resume Desert Drifter...")}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  alert("Resume Desert Drifter...");
                }
              }}
            >
              <div className="progress-item-media">
                <div
                  className="progress-item-media-bg"
                  style={{
                    backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuALMFOUv2fWaQ_1IrKmZluHL1i5TDMhKcuqg2LF86PghJia5zkp2QjiSdIzx0T0OOtJJicE3-bh-ioeHFMGFjMoG9l5duJnR12WMOPXiTsGhu24LZ3PAgINSIhQoTRJDPR-gSIMwyrOVkOWqmOWLOx4ZaB2UGTX3QU-y0bD_bB5Aju8yHI5S00KlXU8HQXg_KiqOzCWn_ErGAfKyaCRd-SCElA7KJCO-71dGgDA2VxQyLmokCV3Tyjp_k8tNMuXvW34PLGah62L39T4')"
                  }}
                />
                <div className="progress-item-media-overlay">
                  <span className="material-symbols-outlined">play_circle</span>
                </div>
              </div>
              <div className="progress-item-info">
                <p className="progress-item-title">Desert Drifter (2024)</p>
                <div className="progress-item-meta">
                  <span>1h 12m left</span>
                  <span>45%</span>
                </div>
                <div className="progress-bar-container">
                  <div className="progress-bar-fill" style={{ width: "45%" }} />
                </div>
              </div>
            </div>

            <div
              className="progress-item-card"
              role="button"
              tabIndex={0}
              onClick={() => alert("Resume Syntax Error...")}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  alert("Resume Syntax Error...");
                }
              }}
            >
              <div className="progress-item-media">
                <div
                  className="progress-item-media-bg"
                  style={{
                    backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuCn1_gVcxWIwFJCnCMH428XC49EMVUwPJNytr3mLIPZy_N7zWc16uuUmiFDLxCkm9t5tTcWGNcx30wS-zDGT4a9CeXFUCipWQORdmnnWtgoRjoF08gbJLwq0IbPglSIrIuC_U6IzgHUrUMU_pd4p5nwOGn2Do0348kKYL0UM0iw-29SzTLGQRAqmFMEL3GvGlI7-lp7wmfE8NliOWU9II_67d8oCLYa3i-YbFPTTVf4LPvvc6wleAb_QsCLCic-Y51dFeu68fGTl5bD')"
                  }}
                />
                <div className="progress-item-media-overlay">
                  <span className="material-symbols-outlined">play_circle</span>
                </div>
              </div>
              <div className="progress-item-info">
                <p className="progress-item-title">Syntax Error - S01E02</p>
                <div className="progress-item-meta">
                  <span>5m left</span>
                  <span>90%</span>
                </div>
                <div className="progress-bar-container">
                  <div className="progress-bar-fill" style={{ width: "90%" }} />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Recent Activity */}
        <section className="column-section">
          <h3 className="column-section-title">
            <span className="material-symbols-outlined" style={{ color: "var(--color-outline)" }}>history</span>
            <span>Activity</span>
          </h3>
          
          <div className="activity-feed">
            <div className="activity-item active">
              <div className="activity-marker">
                <span className="activity-marker-dot" />
              </div>
              <div className="activity-content">
                <div className="activity-header">
                  <span className="activity-badge watched">Watched</span>
                  <span className="activity-time">2h ago</span>
                </div>
                <p className="activity-body">Neon Nexus S03E03</p>
              </div>
            </div>

            <div className="activity-item">
              <div className="activity-marker">
                <span className="activity-marker-dot" />
              </div>
              <div className="activity-content">
                <div className="activity-header">
                  <span className="activity-badge added">Added</span>
                  <span className="activity-time">Yesterday</span>
                </div>
                <p className="activity-body">The Matrix (1999)</p>
              </div>
            </div>

            <div className="activity-item">
              <div className="activity-marker">
                <span className="activity-marker-dot" />
              </div>
              <div className="activity-content">
                <div className="activity-header">
                  <span className="activity-badge watched">Watched</span>
                  <span className="activity-time">2 days ago</span>
                </div>
                <p className="activity-body">Crown of Ash S01E07</p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}

function forwardSetCookie(response: Response): Headers {
  const headers = new Headers();
  const setCookie = response.headers.get("set-cookie");
  if (setCookie) headers.set("set-cookie", setCookie);
  return headers;
}
