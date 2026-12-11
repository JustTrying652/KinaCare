import { Link } from "react-router-dom";

export default function Brand({ to = "/", onClick }) {
  return (
    <Link to={to} className="mc-brand" onClick={onClick}>
      <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
        />
      </svg>
      <span className="mc-brand-text">
        <span className="mc-brand-name">MamaCare</span>
        <span className="mc-brand-tag">Care that connects</span>
      </span>
    </Link>
  );
}