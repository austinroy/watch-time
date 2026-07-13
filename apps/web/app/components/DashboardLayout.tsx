import { Link, NavLink, Form } from "react-router";
import { useState } from "react";
import { Logo } from "./Logo.js";

export function DashboardLayout({
  children,
  displayName,
  isAuthenticated,
}: {
  children: React.ReactNode;
  displayName: string;
  isAuthenticated: boolean;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div style={{ display: "flex", minHeight: "100vh", flexDirection: "column" }}>
      {/* SideNavBar */}
      <nav className={`sidebar-nav ${mobileMenuOpen ? "open" : ""}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <Logo className="brand-icon" />
            <div>
              <h1 className="brand-title">WatchTime</h1>
              <p className="brand-version">v1.0.4-alpha</p>
            </div>
          </div>
        </div>

        <div className="sidebar-cta">
          <button type="button" onClick={() => alert("Search to add content is coming soon!")}>
            <span className="material-symbols-outlined">add</span>
            <span>Add Content</span>
          </button>
        </div>

        <div className="sidebar-links">
          <NavLink to="/dashboard" className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}>
            <span className="material-symbols-outlined">dashboard</span>
            <span>Dashboard</span>
          </NavLink>
          <NavLink to="#" className="sidebar-link">
            <span className="material-symbols-outlined">subscriptions</span>
            <span>Library</span>
          </NavLink>
          <NavLink to="#" className="sidebar-link">
            <span className="material-symbols-outlined">history</span>
            <span>History</span>
          </NavLink>
          <NavLink to="#" className="sidebar-link">
            <span className="material-symbols-outlined">search</span>
            <span>Search</span>
          </NavLink>
          <NavLink to="/import" className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}>
            <span className="material-symbols-outlined">download</span>
            <span>Imports</span>
          </NavLink>
          <NavLink to="#" className="sidebar-link">
            <span className="material-symbols-outlined">settings</span>
            <span>Settings</span>
          </NavLink>
        </div>

        <div className="sidebar-footer">
          <NavLink to="#" className="sidebar-link">
            <span className="material-symbols-outlined">description</span>
            <span>Docs</span>
          </NavLink>
          {isAuthenticated ? (
            <Form method="post" action="/dashboard" style={{ margin: 0 }}>
              <button type="submit" className="sidebar-link" style={{ background: "none", border: "none", width: "100%", textAlign: "left", cursor: "pointer" }}>
                <span className="material-symbols-outlined" style={{ color: "var(--color-status-error)" }}>logout</span>
                <span style={{ color: "var(--color-status-error)" }}>Logout</span>
              </button>
            </Form>
          ) : (
            <Link to="/login" className="sidebar-link">
              <span className="material-symbols-outlined">login</span>
              <span>Sign in</span>
            </Link>
          )}
        </div>
      </nav>

      {/* TopNavBar */}
      <header className="top-header">
        <button type="button" className="mobile-menu-trigger" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
          <span className="material-symbols-outlined">menu</span>
        </button>

        <div className="search-container">
          <span className="material-symbols-outlined search-icon">search</span>
          <input
            className="search-input"
            type="text"
            placeholder="Search across all sources (CMD+K)..."
            onClick={() => alert("Search is coming soon!")}
          />
        </div>

        <div className="header-actions">
          <button type="button" className="action-icon-btn" title="Sync status">
            <span className="material-symbols-outlined">sync</span>
          </button>
          <button type="button" className="action-icon-btn" title="Notifications">
            <span className="material-symbols-outlined">notifications</span>
            <span className="badge-dot"></span>
          </button>
          <div className="user-avatar-container" title={isAuthenticated ? `Logged in as ${displayName}` : "Local guest profile"}>
            <img
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuCMjTiE7hXYaEVxlf9TqXKmlDZ7ZYH5DWjq3Yr8vtlyWe9grZYHt7T6joL74n_6ItzoYVo1QxA8uZXmdxAX3YTB5t9LCwx0k8n6cIA75EUdF1Lm2RgQeNBK1XecwBv3CooosUGE-rnoNfuCdBJjKIzlR1iVeI4ZW59n90ceiV2yjWfHc4pvGwdm0FMDkzywTOY1j-TbbOdWK4l-oTxFL-2ZaQtsMKqlx1eSgMHIhsq3m1J7sXZl54Oc9lK3cVgo6bc8JVPdfDth8Jl_"
              alt="User Settings Avatar"
            />
          </div>
        </div>
      </header>

      {/* Main Canvas */}
      <main className="main-canvas">
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-bottom-nav">
        <NavLink to="/dashboard" className={({ isActive }) => `bottom-nav-item ${isActive ? "active" : ""}`}>
          <span className="material-symbols-outlined">dashboard</span>
          <span>Dash</span>
        </NavLink>
        <NavLink to="#" className="bottom-nav-item">
          <span className="material-symbols-outlined">subscriptions</span>
          <span>Library</span>
        </NavLink>
        <NavLink to="#" className="bottom-nav-item">
          <span className="material-symbols-outlined">search</span>
          <span>Search</span>
        </NavLink>
        <NavLink to="/import" className={({ isActive }) => `bottom-nav-item ${isActive ? "active" : ""}`}>
          <span className="material-symbols-outlined">download</span>
          <span>Imports</span>
        </NavLink>
      </nav>
    </div>
  );
}
