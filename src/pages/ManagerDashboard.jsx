import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ClipboardList, Clock, Wrench, CheckCircle, Sparkles, Search, Download, Trash2 } from "lucide-react";
import Layout from "../components/Layout";
import StatCard from "../components/StatCard";
import StatusBadge from "../components/StatusBadge";
import PriorityBadge from "../components/PriorityBadge";
import LoadingScreen from "../components/LoadingScreen";
import ConfirmDialog from "../components/ConfirmDialog";
import { useToast } from "../components/Toast";
import useComplaints from "../hooks/useComplaints";
import useUsers from "../hooks/useUsers";
import { fmt, STATUSES } from "../utils/store";

export default function ManagerDashboard() {
  const navigate = useNavigate();
  const toast = useToast();
  const { complaints, updateComplaint, deleteComplaint, loading } = useComplaints();
  const { users } = useUsers();
  const staff = users.filter((u) => u.role === "maintenance");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [deleting, setDeleting] = useState(null);

  const count = (...s) => complaints.filter((c) => s.includes(c.status)).length;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return complaints.filter(
      (c) => (filter === "All" || c.status === filter) &&
        `${c.id} ${c.title} ${c.unit} ${c.category} ${c.tenantName} ${c.assignedTo}`.toLowerCase().includes(q)
    );
  }, [complaints, query, filter]);

  const run = async (fn, okMessage, type = "success") => {
    try { await fn(); toast(okMessage, type); } catch (err) { toast(err.message, "error"); }
  };

  const assign = (c, id) => {
    const person = staff.find((s) => s.id === id);
    return run(() => updateComplaint(c.id, { assignedToId: id || null }),
      person ? `${c.id} assigned to ${person.name}` : `${c.id} unassigned`, person ? "success" : "info");
  };

  const close = (c) => run(() => updateComplaint(c.id, { status: "Closed" }), `${c.id} closed`);

  const confirmDelete = async () => {
    const c = deleting;
    setDeleting(null);
    await run(() => deleteComplaint(c.id, c.photos), `${c.id} deleted`);
  };

  const exportCsv = () => {
    const rows = [["Ticket", "Title", "Tenant", "Unit", "Category", "Priority", "Status", "Assigned To", "Submitted"],
      ...visible.map((c) => [c.id, c.title, c.tenantName, c.unit, c.category, c.priority, c.status, c.assignedTo || "", c.createdAt])];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "complaints.csv";
    a.click();
    URL.revokeObjectURL(a.href);
    toast(`Exported ${visible.length} complaints`);
  };

  if (loading) return <Layout title="Manager dashboard"><LoadingScreen inline label="Loading complaints" /></Layout>;

  return (
    <Layout title="Manager dashboard" subtitle="Review, assign and close tenant complaints">
      <div className="stats-grid four">
        <StatCard title="Total complaints" value={complaints.length} icon={<ClipboardList />} />
        <StatCard title="Pending" value={count("Pending")} icon={<Clock />} />
        <StatCard title="Assigned / in progress" value={count("Assigned", "In Progress")} icon={<Wrench />} />
        <StatCard title="Resolved or closed" value={count("Resolved", "Closed")} icon={<CheckCircle />} />
      </div>

      <div className="section-header">
        <div>
          <h2>Complaint queue</h2>
          <p>{visible.length} of {complaints.length} complaints</p>
        </div>
        <button className="secondary-btn" onClick={exportCsv} disabled={!visible.length}>
          <Download size={16} /> Export CSV
        </button>
      </div>

      <div className="toolbar">
        <div className="input-group search">
          <Search size={18} />
          <input placeholder="Search by ticket, tenant, unit or category" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search complaints" />
        </div>
        <select className="field" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by status">
          <option>All</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      <div className="manager-table">
        <table>
          <thead>
            <tr>
              <th>Ticket</th><th>Complaint</th><th>Category</th><th>Priority</th><th>Status</th><th>Assigned to</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((c) => (
              <tr key={c.id}>
                <td><strong>{c.id}</strong><small>{fmt(c.createdAt)}</small></td>
                <td><strong>{c.title}</strong>{c.needsReview && <span className="review-tag">Needs review</span>}<small>{c.tenantName} · {c.unit}</small></td>
                <td><span className="ai-tag"><Sparkles size={13} />{c.category}</span></td>
                <td><PriorityBadge priority={c.priority} /></td>
                <td><StatusBadge status={c.status} /></td>
                <td>
                  <select className="field assign-select" value={c.assignedToId || ""} disabled={c.status === "Closed" || c.status === "Resolved"}
                    onChange={(e) => assign(c, e.target.value)} aria-label={`Assign ${c.id}`}>
                    <option value="">Unassigned</option>
                    {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </td>
                <td>
                  <div className="table-actions">
                    <button className="small-btn" onClick={() => navigate(`/complaint/${c.id}`)}>View</button>
                    {c.status === "Resolved" && <button className="assign-btn" onClick={() => close(c)}>Close</button>}
                    {c.status === "Closed" && <button className="small-btn danger-outline" onClick={() => setDeleting(c)}><Trash2 size={14} /> Delete</button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {visible.length === 0 && (
          <div className="empty-state">
            <ClipboardList size={44} />
            <h3>{complaints.length === 0 ? "No complaints yet" : "No complaints match"}</h3>
            <p>{complaints.length === 0 ? "New tenant complaints will show up here." : "Change the search or status filter."}</p>
          </div>
        )}
      </div>

      {deleting && (
        <ConfirmDialog title={`Delete ${deleting.id}?`} confirmLabel="Delete complaint" danger onConfirm={confirmDelete} onCancel={() => setDeleting(null)}>
          <p>This permanently deletes the complaint, its messages, history and photos. This can't be undone.</p>
        </ConfirmDialog>
      )}
    </Layout>
  );
}