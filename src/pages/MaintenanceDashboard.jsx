import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Wrench, Play, CheckCircle, ClipboardList } from "lucide-react";
import Layout from "../components/Layout";
import StatCard from "../components/StatCard";
import StatusBadge from "../components/StatusBadge";
import PriorityBadge from "../components/PriorityBadge";
import { useToast } from "../components/Toast";
import useComplaints from "../hooks/useComplaints";
import { fmt } from "../utils/store";
import { useAuth } from "../context/AuthContext";
import LoadingScreen from "../components/LoadingScreen";

const TABS = ["Active", "Completed"];

export default function MaintenanceDashboard() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const { complaints, updateComplaint, loading } = useComplaints();
  const [tab, setTab] = useState("Active");

  const tasks = complaints.filter((c) => c.assignedToId === user.id);
  const active = tasks.filter((t) => t.status === "Assigned" || t.status === "In Progress");
  const completed = tasks.filter((t) => t.status === "Resolved" || t.status === "Closed");
  const shown = tab === "Active" ? active : completed;
  const priorityRank = { High: 0, Medium: 1, Low: 2 };
  const sorted = [...shown].sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);

  const move = async (task, status, note) => {
    try {
      await updateComplaint(task.id, { status });
      toast(`${task.id}: ${note.toLowerCase()}`);
    } catch (err) {
      toast(err.message, "error");
    }
  };

  if (loading) return <Layout title="My tasks"><LoadingScreen inline label="Loading your tasks" /></Layout>;

  return (
    <Layout title="My tasks" subtitle="Complaints assigned to you, highest priority first">
      <div className="stats-grid">
        <StatCard title="Assigned tasks" value={tasks.length} icon={<ClipboardList />} />
        <StatCard title="In progress" value={tasks.filter((t) => t.status === "In Progress").length} icon={<Wrench />} />
        <StatCard title="Completed" value={completed.length} icon={<CheckCircle />} />
      </div>

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? "active" : ""} onClick={() => setTab(t)}>
            {t} ({t === "Active" ? active.length : completed.length})
          </button>
        ))}
      </div>

      <div className="task-list">
        {sorted.length === 0 ? (
          <div className="empty-state">
            <Wrench size={44} />
            <h3>{tab === "Active" ? "No active tasks" : "No completed tasks yet"}</h3>
            <p>{tab === "Active" ? "When the manager assigns you a complaint, it will appear here." : "Finished work will be listed here."}</p>
          </div>
        ) : (
          sorted.map((task) => (
            <div className="task-card" key={task.id}>
              <div className="task-main">
                <div className="task-icon"><Wrench size={22} /></div>
                <div>
                  <span className="ticket-id">{task.id}</span>
                  <h3>{task.title}</h3>
                  <p>{task.description}</p>
                  <div className="task-meta">
                    <span>Location: {task.unit}</span>
                    <span>Category: {task.category}</span>
                    <span>Reported {fmt(task.createdAt)}</span>
                  </div>
                </div>
              </div>

              <div className="task-actions">
                <PriorityBadge priority={task.priority} />
                <StatusBadge status={task.status} />
                {task.status === "Assigned" && (
                  <button className="primary-btn compact" onClick={() => move(task, "In Progress", "Work started")}>
                    <Play size={16} /> Start work
                  </button>
                )}
                {task.status === "In Progress" && (
                  <button className="primary-btn compact" onClick={() => move(task, "Resolved", "Work completed")}>
                    <CheckCircle size={16} /> Mark complete
                  </button>
                )}
                <button className="small-btn" onClick={() => navigate(`/complaint/${task.id}`)}>View details</button>
              </div>
            </div>
          ))
        )}
      </div>
    </Layout>
  );
}
