export default function Alert({ kind = "error", children }) {
  if (!children) return null;
  return (
    <div
      className={`mc-alert mc-alert-${kind}`}
      role={kind === "error" ? "alert" : "status"}
    >
      {children}
    </div>
  );
}