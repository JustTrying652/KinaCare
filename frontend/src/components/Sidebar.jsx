import { Link, NavLink } from "react-router-dom";
import Brand from "./Brand";
import Icon from "./Icon";

const MOTHER_LINKS = [
  { to: "/dashboard", label: "My journey", icon: "heart" },
  { to: "/appointments", label: "Appointments", icon: "calendar" },
  { to: "/fund", label: "Delivery fund", icon: "gift" },
  { to: "/danger-check", label: "Danger signs", icon: "alert" },
];

const PROVIDER_LINKS = [{ to: "/provider", label: "Workspace", icon: "clipboard" }];

export default function Sidebar({ role, open, onNavigate, onLogout }) {
  const isMother = role === "mother";
  const links = isMother ? MOTHER_LINKS : PROVIDER_LINKS;

  return (
    <aside id="app-sidebar" className={`mc-sidebar${open ? " is-open" : ""}`}>
      <Brand to={isMother ? "/dashboard" : "/provider"} onClick={onNavigate} />

      {isMother && (
        <Link
          to="/appointments/new"
          className="mc-btn mc-btn-primary mc-btn-block mt-4"
          onClick={onNavigate}
        >
          <Icon name="plus" size={18} /> Book a visit
        </Link>
      )}

      <nav className="mc-side-nav" aria-label="Main">
        {links.map((link) => (
          <NavLink key={link.to} to={link.to} className="mc-side-link" onClick={onNavigate}>
            <Icon name={link.icon} /> {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="mc-side-foot">
        <button type="button" className="mc-side-link" onClick={onLogout}>
          <Icon name="logout" /> Log out
        </button>
      </div>
    </aside>
  );
}