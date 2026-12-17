// Plain, readable formatting. The people using this are not analysts —
// every number should be legible at a glance and read the way they speak.

export function inr(n: number, opts: { compact?: boolean; paise?: boolean } = {}) {
  if (opts.compact) {
    if (n >= 10000000) return `₹${(n / 10000000).toFixed(n >= 100000000 ? 0 : 1)} Cr`;
    if (n >= 100000) return `₹${(n / 100000).toFixed(n >= 1000000 ? 0 : 1)} L`;
    if (n >= 1000) return `₹${(n / 1000).toFixed(n >= 100000 ? 0 : 1)}K`;
  }
  return `₹${Math.round(n).toLocaleString("en-IN", {
    maximumFractionDigits: opts.paise ? 2 : 0,
  })}`;
}

export function pct(n: number, dp = 0) {
  if (!isFinite(n)) return "—";
  return `${n.toFixed(dp)}%`;
}

export function num(n: number) {
  return n.toLocaleString("en-IN");
}

const D = (v: string | number | Date) => (v instanceof Date ? v : new Date(v));

export function timeOf(v: string | number | Date) {
  return D(v).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
}

export function dateOf(v: string | number | Date) {
  return D(v).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function dateFull(v: string | number | Date) {
  return D(v).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
}

export function dayName(v: string | number | Date) {
  return D(v).toLocaleDateString("en-IN", { weekday: "long" });
}

export function dateTime(v: string | number | Date) {
  return `${dateOf(v)}, ${timeOf(v)}`;
}

/** "2 hours ago", "Yesterday", "3 days ago" — never a raw timestamp in a list. */
export function ago(v: string | number | Date, now: number) {
  const t = D(v).getTime();
  const diff = now - t;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? "" : "s"} ago`;
  const days = Math.round(hrs / 24);
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  const months = Math.round(days / 30);
  return `${months} month${months === 1 ? "" : "s"} ago`;
}

/** "in 2 hours", "Overdue by 1 day" — used for follow-up dates. */
export function dueIn(v: string | number | Date, now: number) {
  const t = D(v).getTime();
  const diff = t - now;
  const abs = Math.abs(diff);
  const mins = Math.round(abs / 60000);
  const hrs = Math.round(mins / 60);
  const days = Math.round(hrs / 24);
  const unit = mins < 60 ? `${mins} min` : hrs < 24 ? `${hrs} hour${hrs === 1 ? "" : "s"}` : `${days} day${days === 1 ? "" : "s"}`;
  return diff >= 0 ? `Due in ${unit}` : `Overdue by ${unit}`;
}

export function duration(sec: number) {
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s.toString().padStart(2, "0")}s`;
}

export function initialsOf(name: string) {
  return name
    .replace(/^Dr\.?\s+/i, "")
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

export function isSameDay(a: string | number | Date, b: string | number | Date) {
  const x = D(a);
  const y = D(b);
  return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate();
}

export function startOfDay(v: string | number | Date) {
  const d = D(v);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
