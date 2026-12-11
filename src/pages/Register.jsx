import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { User, Mail, Lock, Home } from "lucide-react";
import AuthShell from "../components/AuthShell";
import { useAuth } from "../context/AuthContext";
import { homePath } from "../utils/store";

export default function Register() {
  const { user, signUp } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", unit: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmSent, setConfirmSent] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  if (user) return <Navigate to={homePath(user.role)} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password.length < 6) return setError("Use at least 6 characters for your password.");
    if (form.password !== form.confirm) return setError("The two passwords don't match.");
    setBusy(true);
    try {
      const { needsConfirmation } = await signUp(form);
      if (needsConfirmation) setConfirmSent(true);
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };

  const field = (id, label, Icon, type = "text", placeholder = "") => (
    <>
      <label htmlFor={id}>{label}</label>
      <div className="input-group">
        <Icon size={18} />
        <input id={id} type={type} placeholder={placeholder} value={form[id]} onChange={set(id)} required disabled={busy} />
      </div>
    </>
  );

  return (
    <AuthShell>
      <div className="login-card">
        <h2>Create your account</h2>
        <p className="form-subtitle">Tenant accounts can submit and track complaints</p>
        {error && <div className="error-message" role="alert">{error}</div>}
        {confirmSent && <div className="success-message">Almost done. Check your email and confirm your address, then sign in.</div>}

        <form onSubmit={submit}>
          {field("name", "Full name", User, "text", "Maria Santos")}
          {field("email", "Email address", Mail, "email", "you@example.com")}
          {field("unit", "Unit", Home, "text", "Unit 4B")}
          {field("password", "Password", Lock, "password", "At least 6 characters")}
          {field("confirm", "Confirm password", Lock, "password", "Repeat your password")}
          <button type="submit" className="primary-btn" disabled={busy}>{busy ? "Creating account…" : "Create account"}</button>
        </form>

        <div className="register-text">
          Already registered? <Link to="/">Sign in</Link>
        </div>
      </div>
    </AuthShell>
  );
}
