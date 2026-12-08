export function formatDate(iso) {
  if (!iso) return "";
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// Local calendar date as YYYY-MM-DD
export function todayISO() {
  return new Date().toLocaleDateString("en-CA");
}

export function addDaysISO(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toLocaleDateString("en-CA");
}

export function formatTime(value) {
  return value ? value.slice(0, 5) : "";
}

export function formatKES(amount) {
  return `KSh ${Number(amount || 0).toLocaleString("en-KE")}`;
}