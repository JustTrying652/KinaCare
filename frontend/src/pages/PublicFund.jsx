import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api/client";
import Alert from "../components/Alert";
import ContributeForm from "../components/ContributeForm";
import Loader from "../components/Loader";
import { formatKES } from "../utils/format";

export default function PublicFund() {
  const { token } = useParams();
  const [fund, setFund] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setFund(await api.getPublicFund(token));
      setError("");
    } catch (err) {
      setError(err.status === 404 ? "This link is not valid." : err.message);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  if (!fund && !error) return <Loader label="Loading" />;

  if (!fund) {
    return (
      <div className="container mc-section">
        <Alert>{error}</Alert>
      </div>
    );
  }

  return (
    <div className="container mc-section">
      <div className="mc-wide mx-auto">
        <p className="mc-eyebrow">Delivery fund</p>
        <h1 className="mb-2">Help {fund.mother_name} get ready for her baby</h1>
        <p className="mc-lead">
          Every contribution goes towards delivery costs and baby essentials.
        </p>

        <section className="mc-card mb-4">
          <div className="mc-fund-raised">{formatKES(fund.raised)}</div>
          <p className="mc-muted">
            raised of {formatKES(fund.goal_amount)} · {fund.supporters}{" "}
            {fund.supporters === 1 ? "contribution" : "contributions"}
          </p>
          <div
            className="mc-meter"
            role="progressbar"
            aria-label="Fund progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={fund.progress}
          >
            <span style={{ width: `${fund.progress}%` }} />
          </div>

          {fund.recent.length > 0 && (
            <ul className="mc-tx-list mt-3">
              {fund.recent.map((r, i) => (
                <li key={i}>
                  <strong>{r.name}</strong>
                  <span>{formatKES(r.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mc-card">
          <h2 className="h5">Contribute with M-Pesa</h2>
          <ContributeForm token={token} onPaid={load} />
        </section>
      </div>
    </div>
  );
}