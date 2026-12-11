import { Link, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Brand from "./Brand";
import Footer from "./Footer";

export default function PublicLayout() {
  const { user } = useAuth();
  const home = user?.role === "mother" ? "/dashboard" : "/provider";

  return (
    <>
      <a className="mc-skip" href="#main">Skip to content</a>
      <header className="mc-pubnav">
        <div className="container mc-pubnav-inner">
          <Brand to="/" />
          <div className="mc-pubnav-actions">
            {user ? (
              <Link className="mc-btn mc-btn-primary mc-btn-sm" to={home}>
                Go to my dashboard
              </Link>
            ) : (
              <>
                <Link className="mc-btn mc-btn-ghost mc-btn-sm" to="/login">Log in</Link>
                <Link className="mc-btn mc-btn-primary mc-btn-sm" to="/register">Get started</Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main id="main">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}