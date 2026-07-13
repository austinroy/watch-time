import { UserButton } from "@clerk/react-router";
import { Link, NavLink } from "react-router";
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
          <Link to="/search" className="sidebar-add-content">
            <span className="material-symbols-outlined">add</span>
            <span>Add Content</span>
          </Link>
        </div>

        <div className="sidebar-links">
          <NavLink to="/dashboard" className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}>
            <span className="material-symbols-outlined">dashboard</span>
            <span>Dashboard</span>
          </NavLink>
          <NavLink to="/library" className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}>
            <span className="material-symbols-outlined">subscriptions</span>
            <span>Library</span>
          </NavLink>
          <NavLink to="/history" className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}>
            <span className="material-symbols-outlined">history</span>
            <span>History</span>
          </NavLink>
          <NavLink to="/search" className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}>
            <span className="material-symbols-outlined">search</span>
            <span>Search</span>
          </NavLink>
          <NavLink to="/import" className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}>
            <span className="material-symbols-outlined">download</span>
            <span>Imports</span>
          </NavLink>
          <NavLink to="/settings" className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}>
            <span className="material-symbols-outlined">settings</span>
            <span>Settings</span>
          </NavLink>
        </div>

        <div className="sidebar-footer">
          <NavLink to="/settings" className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}>
            <span className="material-symbols-outlined">description</span>
            <span>Docs</span>
          </NavLink>
          {!isAuthenticated ? (
            <Link to="/login" className="sidebar-link">
              <span className="material-symbols-outlined">login</span>
              <span>Sign in</span>
            </Link>
          ) : null}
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
            onFocus={() => setMobileMenuOpen(false)}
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
          {isAuthenticated ? (
            <div className="user-avatar-container" title={`Account settings for ${displayName}`}>
              <UserButton />
            </div>
          ) : (
            <Link to="/login" className="header-sign-in">
              <span className="material-symbols-outlined">login</span>
              <span>Sign in</span>
            </Link>
          )}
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
          <NavLink to="/library" className={({ isActive }) => `bottom-nav-item ${isActive ? "active" : ""}`}>
          <span className="material-symbols-outlined">subscriptions</span>
          <span>Library</span>
        </NavLink>
          <NavLink to="/search" className={({ isActive }) => `bottom-nav-item ${isActive ? "active" : ""}`}>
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
