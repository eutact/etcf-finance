import { useEffect, useState, useRef } from "react";
import { NavLink, Link, Outlet, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  CalendarDays,
  Receipt,
  FileBarChart,
  Settings,
  Menu,
  X,
  LogOut,
  CircleHelp,
} from "lucide-react";
import { useAuth, useFinance, mode } from "../app/context";
import { RouteHelp } from "./Help";
import { release } from "../app/release";
const navigationItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/masses", label: "Monthly Masses", icon: CalendarDays },
  { to: "/expenses", label: "Expenses", icon: Receipt },
  { to: "/reports", label: "Reports", icon: FileBarChart },
  { to: "/settings", label: "Settings", icon: Settings },
];
export function Shell() {
  const location = useLocation();
  const preserveForm =
    /^\/(expenses\/.+|masses\/.+|settings\/(system|rates|users))/.test(
      location.pathname,
    );
  const { user, notice, clearNotice } = useFinance(),
    { logout } = useAuth(),
    [open, setOpen] = useState(false),
    navRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) navRef.current?.showModal();
    else navRef.current?.close();
  }, [open]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        e.key === "/" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) &&
        !target.isContentEditable
      ) {
        const search =
          document.getElementById("help-search") ||
          document.getElementById("family-search");
        if (search) {
          e.preventDefault();
          search.focus();
        }
      }
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);
  const navigation = (
    <>
      <div className="workspace-brand">
        <img src="/brand/etcf-logo.png" alt="ETCF" />
        <div>
          <strong>
            ETCF <span>Finance</span>
          </strong>
          <small>Monthly Mass finances</small>
        </div>
        <button
          className="icon-button mobile-only"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
        >
          <X size={20} />
        </button>
      </div>
      <nav aria-label="Finance navigation">
        <div className="nav-section simple-navigation">
          {navigationItems.map((item) => (
            <NavLink
              to={item.to}
              key={item.to}
              className={({ isActive }) =>
                `nav-item ${isActive ? "active" : ""}`
              }
              onClick={() => setOpen(false)}
            >
              <item.icon size={20} />
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>
      <div className="sidebar-bottom">
        <Link
          className="sidebar-help"
          to="/help"
          onClick={() => setOpen(false)}
        >
          <CircleHelp size={17} />
          Help & FAQs
        </Link>
        <button
          className="profile-button"
          aria-label="Sign out"
          onClick={() => logout()}
        >
          <span className="avatar">{user.name.charAt(0)}</span>
          <span>
            <strong>{user.name}</strong>
            <small>{user.role}</small>
          </span>
          <LogOut size={17} />
        </button>
      </div>
    </>
  );
  return (
    <div className="app-shell">
      <aside className="sidebar desktop-sidebar">{navigation}</aside>
      <dialog
        ref={navRef}
        className="mobile-nav-layer"
        aria-label="Finance navigation menu"
        onCancel={() => setOpen(false)}
      >
        <button
          className="nav-backdrop"
          aria-label="Close navigation backdrop"
          onClick={() => setOpen(false)}
        />
        <aside className="sidebar mobile-sidebar">{navigation}</aside>
      </dialog>
      <div className="main-workspace">
        <header className="topbar">
          <div className="topbar-title">
            <button
              className="icon-button mobile-only"
              aria-label="Open navigation"
              aria-expanded={open}
              onClick={() => setOpen(true)}
            >
              <Menu size={21} />
            </button>
            <span>Edmonton Tamil Catholic Family</span>
          </div>
          <Link
            className="icon-button topbar-help"
            to="/help"
            aria-label="Open Help & FAQs"
            title={
              preserveForm ? "Help & FAQs (opens in a new tab)" : "Help & FAQs"
            }
            target={preserveForm ? "_blank" : undefined}
            rel={preserveForm ? "noopener noreferrer" : undefined}
          >
            <CircleHelp size={21} />
          </Link>
          <span className={`mode-label ${mode === "demo" ? "demo" : ""}`}>
            {mode === "demo" ? "Demo mode" : "Private workspace"}
          </span>
        </header>
        <main id="main-content" className="workspace-content">
          <RouteHelp />
          <Outlet />
        </main>
        <footer className="workspace-footer">
          <Link to="/about">ETCF Finance · v{release.version} · About</Link>
          <span>CAD · Edmonton</span>
        </footer>
      </div>
      {notice && (
        <div className="toast" role="status">
          <span>{notice}</span>
          <button
            className="icon-button"
            aria-label="Dismiss notification"
            onClick={clearNotice}
          >
            <X size={17} />
          </button>
        </div>
      )}
    </div>
  );
}
