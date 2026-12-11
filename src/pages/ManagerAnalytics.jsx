import { useMemo, useState } from "react";
import { ClipboardList, CheckCircle, Timer, AlertTriangle } from "lucide-react";
import Layout from "../components/Layout";
import StatCard from "../components/StatCard";
import BarList from "../components/BarList";
import ColumnChart from "../components/ColumnChart";
import useComplaints from "../hooks/useComplaints";
import { STATUSES, OPEN_STATUSES } from "../utils/store";
import useUsers from "../hooks/useUsers";
import LoadingScreen from "../components/LoadingScreen";

const count = (list, fn) => list.filter(fn).length;

const RANGES = [
  { key: "day", label: "Daily", unit: "day", span: "last 14 days" },
  { key: "week", label: "Weekly", unit: "week", span: "last 12 weeks" },
  { key: "month", label: "Monthly", unit: "month", span: "last 12 months" },
  { key: "year", label: "Yearly", unit: "year", span: "last 5 years" },
];

/** Builds the time buckets for the chart, oldest first. */
function buildBuckets(range) {
  const now = new Date();
  const buckets = [];
  const add = (start, end, label) => buckets.push({ key: start.getTime(), start: start.getTime(), end: end.getTime(), label, submitted: 0, resolved: 0 });
  const short = { month: "short", day: "numeric" };

  if (range === "day") {
    for (let i = 13; i >= 0; i--) {
      const s = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      add(s, new Date(s.getFullYear(), s.getMonth(), s.getDate() + 1), s.toLocaleDateString(undefined, short));
    }
  } else if (range === "week") {
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
    for (let i = 11; i >= 0; i--) {
      const s = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() - i * 7);
      add(s, new Date(s.getFullYear(), s.getMonth(), s.getDate() + 7), s.toLocaleDateString(undefined, short));
    }
  } else if (range === "month") {
    for (let i = 11; i >= 0; i--) {
      const s = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label = s.toLocaleDateString(undefined, { month: "short" }) + (s.getMonth() === 0 || i === 11 ? ` '${String(s.getFullYear()).slice(2)}` : "");
      add(s, new Date(s.getFullYear(), s.getMonth() + 1, 1), label);
    }
  } else {
    for (let i = 4; i >= 0; i--) {
      const y = now.getFullYear() - i;
      add(new Date(y, 0, 1), new Date(y + 1, 0, 1), String(y));
    }
  }
  return buckets;
}

function formatDuration(ms) {
  if (ms == null) return "No data yet";
  const hours = ms / 3600000;
  return hours < 48 ? `${hours.toFixed(1)} hours` : `${(hours / 24).toFixed(1)} days`;
}

export default function ManagerAnalytics() {
  const { complaints, loading } = useComplaints();
  const { users } = useUsers();
  const [range, setRange] = useState("day");
  const current = RANGES.find((r) => r.key === range);

  const timeline = useMemo(() => {
    const buckets = buildBuckets(range);
    complaints.forEach((c) => {
      const created = new Date(c.createdAt).getTime();
      const resolved = c.resolvedAt ? new Date(c.resolvedAt).getTime() : null;
      buckets.forEach((b) => {
        if (created >= b.start && created < b.end) b.submitted += 1;
        if (resolved != null && resolved >= b.start && resolved < b.end) b.resolved += 1;
      });
    });
    const submitted = buckets.reduce((s, b) => s + b.submitted, 0);
    const resolved = buckets.reduce((s, b) => s + b.resolved, 0);
    const busiest = buckets.reduce((best, b) => (b.submitted > best.submitted ? b : best), buckets[0]);
    return { buckets, submitted, resolved, busiest };
  }, [complaints, range]);

  const data = useMemo(() => {
    const total = complaints.length;
    const done = count(complaints, (c) => c.status === "Resolved" || c.status === "Closed");
    const timed = complaints.filter((c) => c.resolvedAt);
    const avgMs = timed.length ? timed.reduce((sum, c) => sum + (new Date(c.resolvedAt) - new Date(c.createdAt)), 0) / timed.length : null;
    return {
      total, avgMs,
      rate: total ? Math.round((done / total) * 100) : 0,
      urgent: count(complaints, (c) => c.priority === "High" && OPEN_STATUSES.includes(c.status)),
      byStatus: STATUSES.map((s) => ({ label: s, value: count(complaints, (c) => c.status === s), tone: s.toLowerCase().replace(/\s+/g, "-") })),
      byPriority: ["High", "Medium", "Low"].map((p) => ({ label: p, value: count(complaints, (c) => c.priority === p), tone: `priority-${p.toLowerCase()}` })),
      byCategory: Object.entries(complaints.reduce((acc, c) => ({ ...acc, [c.category]: (acc[c.category] || 0) + 1 }), {}))
        .sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value })),
    };
  }, [complaints]);

  if (loading) return <Layout title="Analytics"><LoadingScreen inline label="Crunching the numbers" /></Layout>;

  const workload = users.filter((u) => u.role === "maintenance").map((s) => ({
    name: s.name,
    active: count(complaints, (c) => c.assignedToId === s.id && (c.status === "Assigned" || c.status === "In Progress")),
    completed: count(complaints, (c) => c.assignedToId === s.id && (c.status === "Resolved" || c.status === "Closed")),
  }));

  return (
    <Layout title="Analytics" subtitle="How complaints are trending and how the team is doing">
      <div className="stats-grid four">
        <StatCard title="Total complaints" value={data.total} icon={<ClipboardList />} />
        <StatCard title="Resolution rate" value={`${data.rate}%`} icon={<CheckCircle />} />
        <StatCard title="Avg. time to resolve" value={<span className="stat-text">{formatDuration(data.avgMs)}</span>} icon={<Timer />} />
        <StatCard title="High priority still open" value={data.urgent} icon={<AlertTriangle />} />
      </div>

      <div className="panel chart-panel">
        <div className="section-header">
          <div>
            <h3>Complaints per {current.unit}</h3>
            <p>
              {timeline.submitted} submitted and {timeline.resolved} resolved in the {current.span}
              {timeline.busiest.submitted > 0 && <> · busiest: {timeline.busiest.label} ({timeline.busiest.submitted})</>}
            </p>
          </div>
          <div className="tabs" role="tablist" style={{ margin: 0 }}>
            {RANGES.map((r) => (
              <button key={r.key} role="tab" aria-selected={range === r.key} className={range === r.key ? "active" : ""} onClick={() => setRange(r.key)}>
                {r.label}
              </button>
            ))}
          </div>
        </div>
        <ColumnChart data={timeline.buckets} />
      </div>

      <div className="analytics-grid">
        <div className="panel"><h3>By status</h3><BarList items={data.byStatus} /></div>
        <div className="panel"><h3>By priority</h3><BarList items={data.byPriority} /></div>
        <div className="panel">
          <h3>By category</h3>
          {data.byCategory.length ? <BarList items={data.byCategory} /> : <p className="muted">No complaints yet.</p>}
        </div>
        <div className="panel">
          <h3>Maintenance workload</h3>
          {workload.length === 0 ? <p className="muted">No maintenance staff yet. Add some in User management.</p> : (
            <table className="mini-table">
              <thead><tr><th>Staff</th><th>Active</th><th>Completed</th></tr></thead>
              <tbody>{workload.map((w) => <tr key={w.name}><td>{w.name}</td><td>{w.active}</td><td>{w.completed}</td></tr>)}</tbody>
            </table>
          )}
        </div>
      </div>
    </Layout>
  );
}
