import { useState } from "react";
import Modal from "./Modal";

export default function AddUserModal({ onAdd, onClose }) {
  const [form, setForm] = useState({ name: "", email: "", role: "maintenance", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) return setError("Use at least 6 characters for the temporary password.");
    setBusy(true);
    setError("");
    try {
      await onAdd(form);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Modal title="Add user" onClose={onClose}>
      <form className="form-panel modal-form" onSubmit={submit}>
        {error && <div className="error-message" role="alert">{error}</div>}

        <label htmlFor="u-name">Full name</label>
        <input id="u-name" className="field" value={form.name} onChange={set("name")} required autoFocus />

        <label htmlFor="u-email">Email address</label>
        <input id="u-email" type="email" className="field" value={form.email} onChange={set("email")} required />

        <label htmlFor="u-role">Role</label>
        <select id="u-role" className="field full" value={form.role} onChange={set("role")}>
          <option value="maintenance">Maintenance staff</option>
          <option value="manager">Manager</option>
        </select>

        <label htmlFor="u-pass">Temporary password</label>
        <input id="u-pass" type="text" className="field" value={form.password} onChange={set("password")} required minLength={6} />

        <div className="form-actions">
          <button type="button" className="secondary-btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="primary-btn compact" disabled={busy}>{busy ? "Adding…" : "Add user"}</button>
        </div>
      </form>
    </Modal>
  );
}
