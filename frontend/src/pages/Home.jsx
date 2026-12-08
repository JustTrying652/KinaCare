import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const FEATURES = [
  {
    num: "01",
    title: "Your journey, week by week",
    text: "Enter your due date and MamaCare lays out your eight antenatal visits and shows which one is next.",
  },
  {
    num: "02",
    title: "Book and confirm visits",
    text: "Request a visit at a nearby facility. The clinic confirms it or suggests a better day, and you decide.",
  },
  {
    num: "03",
    title: "Know when to go",
    text: "A quick danger-sign check tells you when something cannot wait for your next appointment.",
  },
];

export default function Home() {
  const { user } = useAuth();
  const home = user?.role === "mother" ? "/dashboard" : "/provider";

  return (
    <>
      <section className="mc-landing-hero">
        <div className="container">
          <p className="mc-eyebrow">Maternal care for Kenya</p>
          <h1>Every antenatal visit, on track.</h1>
          <p className="mc-lead">
            MamaCare turns your due date into a personal schedule of visits, helps you book
            them, and shows you when something needs attention now.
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
      </section>

      <section className="mc-section">
        <div className="container">
          <div className="row g-4">
            {FEATURES.map((f) => (
              <div className="col-md-4" key={f.num}>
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
          <div className="mc-stat">
            <strong>4%</strong>
            <p>
              of Kenyan women complete all eight recommended antenatal visits. MamaCare exists
              to close that gap.
              <small>Source: Kenya Demographic and Health Survey 2022, as cited in published research.</small>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}