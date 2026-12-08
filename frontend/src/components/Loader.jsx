export default function Loader({ label = "Loading" }) {
  return (
    <div className="mc-loader" role="status">
      <div className="mc-spinner" />
      <span>{label}…</span>
    </div>
  );
}