import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ClipboardList, Clock, CheckCircle, Plus, Inbox } from "lucide-react";
import Layout from "../components/Layout";
import StatCard from "../components/StatCard";
import StatusBadge from "../components/StatusBadge";
import PriorityBadge from "../components/PriorityBadge";
import useComplaints from "../hooks/useComplaints";
import { fmt, OPEN_STATUSES } from "../utils/store";
import { useAuth } from "../context/AuthContext";
import LoadingScreen from "../components/LoadingScreen";

const TABS = ["All", "Open", "Resolved"];

export default function TenantDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { complaints, loading } = useComplaints();
  const [tab, setTab] = useState("All");

  const mine = useMemo(() => complaints.filter((c) => c.tenantId === user.id), [complaints, user.id]);
  const open = mine.filter((c) => OPEN_STATUSES.includes(c.status));
  const done = mine.filter((c) => !OPEN_STATUSES.includes(c.status));
  const shown = tab === "All" ? mine : tab === "Open" ? open : done;

  if (loading) return <Layout title="My complaints"><LoadingScreen inline label="Loading your complaints" /></Layout>;

  return (
    <Layout title={`Hello, ${user.name.split(" ")[0]}`} subtitle="Track the complaints you've submitted">
      <div className="stats-grid">
        <StatCard title="Total complaints" value={mine.length} icon={<ClipboardList />} />
        <StatCard title="Open" value={open.length} icon={<Clock />} />
        <StatCard title="Resolved or closed" value={done.length} icon={<CheckCircle />} />
      </div>

      <div className="section-header">
        <div>
          <h2>Your complaints</h2>
          <p>Select a complaint to see its history and message the team</p>
        </div>
        <button className="primary-btn compact" onClick={() => navigate("/submit-complaint")}>
          <Plus size={16} /> New complaint
        </button>
      </div>

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? "active" : ""} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>

      <div className="task-list">
        {shown.length === 0 ? (
          <div className="empty-state">
            <Inbox size={44} />
            <h3>{mine.length === 0 ? "No complaints yet" : "Nothing in this view"}</h3>
            <p>{mine.length === 0 ? "Something broken or bothering you? Report it and we'll route it to the right person." : "Try another tab."}</p>
            {mine.length === 0 && <button className="primary-btn compact" onClick={() => navigate("/submit-complaint")}>Submit your first complaint</button>}
          </div>
        ) : (
          shown.map((c) => (
            <button key={c.id} className="task-card clickable" onClick={() => navigate(`/complaint/${c.id}`)}>
              <div className="task-main">
                <div>
                  <span className="ticket-id">{c.id}</span>
                  <h3>{c.title}</h3>
                  <p>{c.description}</p>
                  <div className="task-meta">
                    <span>{c.category}</span>
                    <span>{c.unit}</span>
                    <span>Submitted {fmt(c.createdAt)}</span>
                    <span>{c.assignedTo ? `Handled by ${c.assignedTo}` : "Waiting for assignment"}</span>
                  </div>
                </div>
              </div>
              <div className="task-actions">
                <PriorityBadge priority={c.priority} />
                <StatusBadge status={c.status} />
              </div>
            </button>
          ))
        )}
      </div>
    </Layout>
  );
}
