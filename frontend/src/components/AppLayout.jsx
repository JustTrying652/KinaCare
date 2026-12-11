import { useEffect, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Footer from "./Footer";
import Icon from "./Icon";
import Sidebar from "./Sidebar";

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const handleLogout = () => {
    navigate("/");
    logout();
  };

  const name = [user.first_name, user.last_name].filter(Boolean).join(" ") || user.username;

  return (
    <div className="mc-app">
      <a className="mc-skip" href="#main">Skip to content</a>

      <Sidebar
        role={user.role}
        open={open}
        onNavigate={() => setOpen(false)}
        onLogout={handleLogout}
      />
      {open && <div className="mc-scrim" onClick={() => setOpen(false)} aria-hidden="true" />}

      <div className="mc-app-main">
        <header className="mc-topbar">
          <button
            type="button"
            className="mc-icon-btn mc-menu-btn"
            aria-label="Open menu"
            aria-controls="app-sidebar"
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            <Icon name="menu" />
          </button>
          <div className="mc-topbar-user">
            <span className="mc-avatar" aria-hidden="true">{name.charAt(0).toUpperCase()}</span>
            <span>{name}</span>
          </div>
        </header>

        <main id="main" className="mc-app-content">
          <Outlet />
        </main>
        <Footer />
      </div>
    </div>
  );
}