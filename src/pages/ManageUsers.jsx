import { useMemo, useState } from "react";
import { Users, Search, UserPlus, Trash2, ShieldCheck, Wrench, Home } from "lucide-react";
import Layout from "../components/Layout";
import StatCard from "../components/StatCard";
import AddUserModal from "../components/AddUserModal";
import ConfirmDialog from "../components/ConfirmDialog";
import LoadingScreen from "../components/LoadingScreen";
import { useToast } from "../components/Toast";
import useComplaints from "../hooks/useComplaints";
import useUsers from "../hooks/useUsers";
import { useAuth } from "../context/AuthContext";
import { addUser, removeUser } from "../services/db";

const ROLE_LABEL = { tenant: "Tenant", manager: "Manager", maintenance: "Maintenance" };
const TABS = [["all", "All"], ["tenant", "Tenants"], ["manager", "Managers"], ["maintenance", "Maintenance"]];

export default function ManageUsers() {
  const toast = useToast();
  const { user: me } = useAuth();
  const { complaints, refresh: refreshComplaints } = useComplaints();
  const { users, loading, refresh } = useUsers();
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState(null);

  const countRole = (r) => users.filter((u) => u.role === r).length;
  const activeTasks = (u) => complaints.filter((c) => c.assignedToId === u.id && (c.status === "Assigned" || c.status === "In Progress")).length;
  const filed = (u) => complaints.filter((c) => c.tenantId === u.id).length;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => (tab === "all" || u.role === tab) && `${u.name} ${u.email} ${u.unit || ""}`.toLowerCase().includes(q));
  }, [users, tab, query]);

  const handleAdd = async (form) => {
    await addUser(form); // throws with the server's message if it fails; the modal shows it
    await refresh();
    setAdding(false);
    toast(`${form.name.trim()} added as ${ROLE_LABEL[form.role].toLowerCase()}`);
  };

  const confirmRemove = async () => {
    const target = removing;
    setRemoving(null);
    try {
      const { reassigned } = await removeUser(target.id);
      await Promise.all([refresh(), refreshComplaints()]);
      toast(reassigned ? `${target.name} removed. ${reassigned} ticket${reassigned > 1 ? "s" : ""} returned to the queue` : `${target.name} removed`);
    } catch (err) {
      toast(err.message, "error");
    }
  };

  if (loading) return <Layout title="User management"><LoadingScreen inline label="Loading users" /></Layout>;

  return (
    <Layout title="User management" subtitle="Everyone with access to TenantEase">
      <div className="stats-grid four">
        <StatCard title="Total users" value={users.length} icon={<Users />} />
        <StatCard title="Tenants" value={countRole("tenant")} icon={<Home />} />
        <StatCard title="Managers" value={countRole("manager")} icon={<ShieldCheck />} />
        <StatCard title="Maintenance staff" value={countRole("maintenance")} icon={<Wrench />} />
      </div>

      <div className="section-header">
        <div>
          <h2>Users</h2>
          <p>Tenants register themselves. You can add managers and maintenance staff, and remove any account except your own.</p>
        </div>
        <button className="primary-btn compact" onClick={() => setAdding(true)}><UserPlus size={16} /> Add user</button>
      </div>

      <div className="toolbar">
        <div className="tabs" role="tablist" style={{ margin: 0 }}>
          {TABS.map(([key, label]) => (
            <button key={key} role="tab" aria-selected={tab === key} className={tab === key ? "active" : ""} onClick={() => setTab(key)}>{label}</button>
          ))}
        </div>
        <div className="input-group search">
          <Search size={18} />
          <input placeholder="Search by name, email or unit" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search users" />
        </div>
      </div>

      <div className="manager-table">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Details</th><th>Actions</th></tr></thead>
          <tbody>
            {visible.map((u) => (
              <tr key={u.id}>
                <td><strong>{u.name}</strong>{u.id === me.id && <small>You</small>}</td>
                <td>{u.email}</td>
                <td><span className={`role role-${u.role}`}>{ROLE_LABEL[u.role]}</span></td>
                <td>
                  {u.role === "tenant" && <>{u.unit || "No unit"}<small>{filed(u)} complaint{filed(u) === 1 ? "" : "s"} filed</small></>}
                  {u.role === "maintenance" && <>{activeTasks(u)} active task{activeTasks(u) === 1 ? "" : "s"}</>}
                  {u.role === "manager" && <span className="muted">Full access</span>}
                </td>
                <td>
                  {u.id === me.id
                    ? <span className="muted">Your account</span>
                    : <button className="small-btn danger-outline" onClick={() => setRemoving(u)}><Trash2 size={14} /> Remove</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {visible.length === 0 && (
          <div className="empty-state"><Users size={44} /><h3>No users match</h3><p>Change the tab or search.</p></div>
        )}
      </div>

      {adding && <AddUserModal onAdd={handleAdd} onClose={() => setAdding(false)} />}

      {removing && (
        <ConfirmDialog title={`Remove ${removing.name}?`} confirmLabel="Remove user" danger onConfirm={confirmRemove} onCancel={() => setRemoving(null)}>
          <p>They will no longer be able to sign in. This can't be undone.</p>
          {removing.role === "tenant" && (
            <p className="warn">Their {filed(removing)} complaint{filed(removing) === 1 ? "" : "s"} will stay in the system, but they will no longer be able to sign in or see them.</p>
          )}
          {removing.role === "maintenance" && activeTasks(removing) > 0 && (
            <p className="warn">{activeTasks(removing)} active task{activeTasks(removing) > 1 ? "s" : ""} assigned to them will go back to the pending queue.</p>
          )}
        </ConfirmDialog>
      )}
    </Layout>
  );
}