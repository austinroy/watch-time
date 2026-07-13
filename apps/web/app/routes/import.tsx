import { createApiClient } from "@watch-time/api-client";
import { getAuth } from "@clerk/react-router/server";
import { loadWebConfig } from "@watch-time/config";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { useEffect, useState } from "react";
import { DashboardLayout } from "../components/DashboardLayout.js";
import { defaultGuestData, readGuestData } from "../lib/guest-storage.js";

export async function loader(args: LoaderFunctionArgs) {
  const { userId, getToken } = await getAuth(args);
  if (!userId) return { authenticated: false as const, user: null };

  const token = await getToken();
  if (!token) return { authenticated: false as const, user: null };

  const config = loadWebConfig();
  const api = createApiClient({ baseUrl: config.API_URL, accessToken: token });
  return { authenticated: true as const, user: await api.me.profile() };
}

export default function Import() {
  const loaderData = useLoaderData<typeof loader>();
  const [guestData, setGuestData] = useState(defaultGuestData);

  useEffect(() => {
    if (!loaderData.authenticated) setGuestData(readGuestData(window.localStorage));
  }, [loaderData.authenticated]);

  return (
    <DashboardLayout
      displayName={loaderData.user?.displayName ?? guestData.displayName}
      isAuthenticated={loaderData.authenticated}
    >
      {/* Header Area */}
      <section className="page-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "16px", marginBottom: "32px" }}>
        <div>
          <h2>TV Time Import</h2>
          <p style={{ maxWidth: "600px", marginTop: "8px" }}>
            Upload your GDPR export ZIP file from TV Time. We'll match your watched history to our local database and TMDB.
          </p>
        </div>
        <div style={{ display: "flex", gap: "12px" }}>
          <button type="button" className="toolbar-btn" style={{ border: "1px solid var(--color-outline-variant)" }} onClick={() => alert("Cancelled import")}>
            Cancel
          </button>
          <button type="button" className="toolbar-btn" style={{ backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)", opacity: 0.5, cursor: "not-allowed" }} disabled>
            <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>check_circle</span>
            <span>Commit Import</span>
          </button>
        </div>
      </section>

      {/* Import Grid */}
      <div className="import-grid">
        {/* Left Column: Upload & Status */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* Upload Dropzone */}
          <div
            className="dropzone"
            role="button"
            tabIndex={0}
            onClick={() => alert("File browser opened (Simulation)")}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                alert("File browser opened (Simulation)");
              }
            }}
          >
            <div className="dropzone-icon-container">
              <span className="material-symbols-outlined" style={{ fontSize: "32px" }}>upload_file</span>
            </div>
            <h3>Upload GDPR Archive</h3>
            <p>Drag and drop your TV Time .zip file here, or click to browse.</p>
            <button type="button">Select File</button>
          </div>

          {/* Status Card */}
          <div className="status-card">
            <h3>
              <span className="material-symbols-outlined animate-spin" style={{ color: "var(--color-primary)", marginRight: "8px" }}>sync</span>
              <span>Processing</span>
            </h3>
            
            <div className="status-list">
              <div className="status-row">
                <span className="status-label">Extracting Archive</span>
                <span className="status-value done">
                  <span className="material-symbols-outlined" style={{ fontSize: "16px" }}>check</span>
                  <span>Done</span>
                </span>
              </div>
              <div className="status-row">
                <span className="status-label">Matching Titles</span>
                <span className="status-value processing">78%</span>
              </div>
              
              <div className="progress-bar-thin">
                <div className="progress-bar-thin-fill" style={{ width: "78%" }} />
              </div>

              <div className="stats-grid-small">
                <div className="small-stat-item">
                  <h4>Total Records</h4>
                  <p>4,281</p>
                </div>
                <div className="small-stat-item">
                  <h4>Matched</h4>
                  <p className="tertiary">3,339</p>
                </div>
                <div className="small-stat-item">
                  <h4>Errors</h4>
                  <p className="error">0</p>
                </div>
                <div className="small-stat-item">
                  <h4>Ambiguities</h4>
                  <p className="warning">3</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Review Area */}
        <div className="resolution-panel">
          <div className="resolution-header">
            <div className="resolution-title">
              <span className="material-symbols-outlined">warning</span>
              <h3>Review Required (3)</h3>
            </div>
            <div className="resolution-subtitle">Resolve ambiguities to continue</div>
          </div>

          <div className="resolution-list">
            {/* Item 1 */}
            <div className="resolve-card">
              <div className="resolve-grid">
                <div>
                  <div className="resolve-source-label">Source (TV Time)</div>
                  <div className="resolve-source-name">"Doctor Who"</div>
                  <div className="resolve-source-meta">Watched: 124 episodes</div>
                </div>
                <div>
                  <div className="resolve-match-label">Best Match</div>
                  <div className="resolve-match-preview">
                    <div className="resolve-match-poster">
                      <img
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuDCRhUJEDsegMiI8HgYxNSVkPasiWAU6zVjet8gqFoqS0qoMkq6d8I2lDSsDgkPApriOulQQk6Or5D5oVlfZWfy21RFuHKjCKbLyoAD73dlBtDJmSOMHW1BwcyR9fyWZPLS5WSEyQe-nCuLXARsO6icKGssXg6KNwc-dl3RbiwPVtuaid6nkvMDHdKCQyY93WxJPtXGqd8nE0KxvRjeOaBrorOh1pmni3_vI7pgxTkae4q3QeQz1iPmjDyN1QXOoBF1abSOXoqRrAt7"
                        alt="Doctor Who Poster"
                      />
                    </div>
                    <div className="resolve-match-details">
                      <h4>Doctor Who (2005)</h4>
                      <p>TMDB: 57243 • Sci-Fi & Fantasy</p>
                      <div className="resolve-match-confidence">Confidence: 89%</div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="resolve-actions">
                <button type="button" className="skip" onClick={() => alert("Skipped")}>Skip</button>
                <button type="button" className="alternative" onClick={() => alert("Search alternative matches")}>Alternative</button>
                <button type="button" className="accept" onClick={() => alert("Match accepted!")}>Accept Match</button>
              </div>
            </div>

            {/* Item 2 */}
            <div className="resolve-card">
              <div className="resolve-grid">
                <div>
                  <div className="resolve-source-label">Source (TV Time)</div>
                  <div className="resolve-source-name">"The Office"</div>
                  <div className="resolve-source-meta">Watched: 201 episodes</div>
                </div>
                <div>
                  <div className="resolve-match-label" style={{ color: "var(--color-status-warning)" }}>Low Confidence</div>
                  <div className="resolve-match-preview">
                    <div className="resolve-match-poster">
                      <img
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuAhrq9TqIYRF4z_BHhhl0Zenx3B-3a96sMSqO_mjZAjzcFfh0ktPLKCxmyUBJke2cVnGamaE3Fifx4iMfqZaf1ZeJNpv2crC6dlxgVGC8gxBP1Ht8KInKFf4F7S298QL82TIgyfInxV5A6opry8QKxBBmqlJQQOKyGyr-K3V6_7_rexG4RzN1YynnuYzCsRQKsUSrXnWamW0MZDwyg8kVAAFkaV8j58WhFC1Mg58Yu4bKlCqAx1W-NbNi-qgVEAdBDx7iJdOK84RXVO"
                        alt="The Office Poster"
                      />
                    </div>
                    <div className="resolve-match-details">
                      <h4>The Office (US) (2005)</h4>
                      <p>TMDB: 2316 • Comedy</p>
                      <div className="resolve-match-confidence low">Confidence: 51% (Conflict with UK version)</div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="resolve-actions">
                <button type="button" className="skip" onClick={() => alert("Skipped")}>Skip</button>
                <button type="button" className="alternative" onClick={() => alert("Search alternative matches")}>Alternative</button>
                <button type="button" className="accept" onClick={() => alert("Match accepted!")}>Accept Match</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
