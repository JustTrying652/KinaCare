import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const FEATURES = [
  {
    num: "01",
    title: "Your journey, week by week",
    text: "Enter your due date and MamaCare maps out your eight recommended antenatal visits, showing what to expect next.",
  },
  {
    num: "02",
    title: "Book and confirm visits",
    text: "Request a visit at a health facility. Your clinic confirms it or suggests a better day, and you decide.",
  },
  {
    num: "03",
    title: "Know when to go",
    text: "A quick danger-sign check tells you when something cannot wait for your next appointment.",
  },
  {
    num: "04",
    title: "Save for delivery",
    text: "Set a goal and share a link, so family and friends can contribute by M-Pesa.",
  },
];

export default function Home() {
  const { user } = useAuth();
  const home = user?.role === "mother" ? "/dashboard" : "/provider";

  return (
    <>
      <section className="mc-hero2">
        <div className="container mc-hero2-grid">
          <div>
            <span className="mc-badge">Based on the 8-contact antenatal model</span>
            <h1>Every antenatal visit, right on track.</h1>
            <p className="mc-lead">
              MamaCare turns your due date into a personalised schedule of visits, helps you
              book at local health centres, and guides you when you need urgent attention.
            </p>
            <div className="mc-actions">
              {user ? (
                <Link to={home} className="mc-btn mc-btn-primary">
                  Go to my dashboard
                </Link>
              ) : (
                <>
                  <Link to="/register" className="mc-btn mc-btn-primary">
                    Start my journey
                  </Link>
                  <Link to="/login" className="mc-btn mc-btn-ghost">
                    I already have an account
                  </Link>
                </>
              )}
            </div>
          </div>
          <div className="mc-hero-photo" aria-hidden="true" />
        </div>
      </section>

      <section className="mc-section">
        <div className="container">
          <div className="row g-4">
            {FEATURES.map((f) => (
              <div className="col-md-6 col-lg-3" key={f.num}>
                <article className="mc-card mc-feature h-100">
                  <span className="mc-feature-num">{f.num}</span>
                  <h3>{f.title}</h3>
                  <p>{f.text}</p>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="pb-5">
        <div className="container">
          <div className="mc-banner">
            <div className="mc-banner-main">
              <div className="mc-ring" aria-hidden="true">
                <strong>9.5%</strong>
              </div>
              <div>
                <h2>About 1 in 10 Kenyan women have eight or more antenatal visits.</h2>
                <small>
                  Source: Kenya Mini Demographic and Health Survey 2025-26 (4% in the 2022 KDHS).
                </small>
              </div>
            </div>
            <p className="mc-banner-side mb-0">
              Every visit is a step towards a safe delivery for you and your baby.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}