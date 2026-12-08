import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function HeartIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
      />
    </svg>
  );
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <header className="mc-nav">
      <div className="container mc-nav-inner">
        <Link to="/" className="mc-brand">
          <HeartIcon /> MamaCare
        </Link>

        <nav className="mc-nav-links" aria-label="Main">
          {user?.role === "mother" && (
            <>
              <NavLink to="/dashboard">My journey</NavLink>
              <NavLink to="/appointments">Appointments</NavLink>
              <NavLink to="/fund">Delivery fund</NavLink>
              <NavLink to="/danger-check">Danger signs</NavLink>
            </>
          )}
          {(user?.role === "provider" || user?.role === "admin") && (
            <NavLink to="/provider">Workspace</NavLink>
          )}
        </nav>

        <div className="mc-nav-actions">
          {user ? (
            <>
              <span className="mc-nav-user">{user.first_name || user.username}</span>
              <button className="mc-btn mc-btn-ghost mc-btn-sm" onClick={handleLogout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <Link className="mc-btn mc-btn-ghost mc-btn-sm" to="/login">
                Log in
              </Link>
              <Link className="mc-btn mc-btn-primary mc-btn-sm" to="/register">
                Get started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}