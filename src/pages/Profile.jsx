import { useState } from "react";
import { ClipboardList, Clock, CheckCircle, Wrench, Users } from "lucide-react";
import Layout from "../components/Layout";
import StatCard from "../components/StatCard";
import { useToast } from "../components/Toast";
import useComplaints from "../hooks/useComplaints";
import { useAuth } from "../context/AuthContext";
import useUsers from "../hooks/useUsers";
import { OPEN_STATUSES } from "../utils/store";

const ROLE_LABEL = { tenant: "Tenant", manager: "Manager", maintenance: "Maintenance staff" };

export default function Profile() {
  const toast = useToast();
  const { user, updateProfile, changePassword } = useAuth();
  const { complaints } = useComplaints();
  const { users } = useUsers(user.role === "manager");

  const [form, setForm] = useState({ name: user.name, phone: user.phone || "", unit: user.unit || "" });
  const [saving, setSaving] = useState(false);
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwError, setPwError] = useState("");

  const initials = user.name.split(" ").map((p) => p[0]).slice(0, 2).join("");
  const changed = form.name.trim() !== user.name || form.phone.trim() !== (user.phone || "") || (user.role === "tenant" && form.unit.trim() !== (user.unit || ""));

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile(form);
      toast("Profile updated");
    } catch (err) {
      toast(err.message, "error");
    }
    setSaving(false);
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setPwError("");
    if (pw.next.length < 6) return setPwError("Use at least 6 characters for the new password.");
    if (pw.next !== pw.confirm) return setPwError("The new passwords don't match.");
    try {
      await changePassword(pw.current, pw.next);
      setPw({ current: "", next: "", confirm: "" });
      toast("Password changed");
    } catch (err) {
      setPwError(err.message);
    }
  };

  const mine = complaints.filter((c) => c.tenantId === user.id);
  const tasks = complaints.filter((c) => c.assignedToId === user.id);
  const team = users.filter((u) => u.role !== "tenant").length;

  const stats = {
    tenant: [
      ["Complaints filed", mine.length, <ClipboardList />],
      ["Open", mine.filter((c) => OPEN_STATUSES.includes(c.status)).length, <Clock />],
      ["Resolved or closed", mine.filter((c) => !OPEN_STATUSES.includes(c.status)).length, <CheckCircle />],
    ],
    maintenance: [
      ["Assigned tasks", tasks.length, <ClipboardList />],
      ["In progress", tasks.filter((c) => c.status === "In Progress").length, <Wrench />],
      ["Completed", tasks.filter((c) => c.status === "Resolved" || c.status === "Closed").length, <CheckCircle />],
    ],
    manager: [
      ["Total complaints", complaints.length, <ClipboardList />],
      ["Pending", complaints.filter((c) => c.status === "Pending").length, <Clock />],
      ["Staff accounts", team, <Users />],
    ],
  }[user.role];

  return (
    <Layout title="My profile" subtitle="Your account details and activity">
      <div className="panel profile-head">
        <div className="avatar large">{initials}</div>
        <div>
          <h2>{user.name}</h2>
          <p className="muted">{user.email}</p>
          <span className={`role role-${user.role}`}>{ROLE_LABEL[user.role]}</span>
        </div>
      </div>

      <div className="stats-grid">
        {stats.map(([title, value, icon]) => <StatCard key={title} title={title} value={value} icon={icon} />)}
      </div>

      <div className="analytics-grid">
        <form className="panel form-panel" onSubmit={saveProfile}>
          <h3>Account details</h3>

          <label htmlFor="p-name">Full name</label>
          <input id="p-name" className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />

          <label htmlFor="p-email">Email address</label>
          <input id="p-email" className="field" value={user.email} disabled />

          <label htmlFor="p-phone">Phone number <span className="optional">(optional)</span></label>
          <input id="p-phone" type="tel" className="field" placeholder="e.g. 0917 123 4567" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />

          {user.role === "tenant" && (
            <>
              <label htmlFor="p-unit">Unit</label>
              <input id="p-unit" className="field" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} required />
            </>
          )}

          <div className="form-actions">
            <button type="submit" className="primary-btn compact" disabled={!changed || saving || !form.name.trim()}>Save changes</button>
          </div>
        </form>

        <form className="panel form-panel" onSubmit={savePassword}>
          <h3>Change password</h3>
          {pwError && <div className="error-message" role="alert">{pwError}</div>}

          <label htmlFor="pw-current">Current password</label>
          <input id="pw-current" type="password" className="field" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} required autoComplete="current-password" />

          <label htmlFor="pw-next">New password</label>
          <input id="pw-next" type="password" className="field" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} required autoComplete="new-password" />

          <label htmlFor="pw-confirm">Confirm new password</label>
          <input id="pw-confirm" type="password" className="field" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} required autoComplete="new-password" />

          <div className="form-actions">
            <button type="submit" className="primary-btn compact">Update password</button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
