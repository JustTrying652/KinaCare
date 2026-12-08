export default function Chip({ tone = "", children }) {
  return <span className={`mc-chip${tone ? ` mc-chip-${tone}` : ""}`}>{children}</span>;
}