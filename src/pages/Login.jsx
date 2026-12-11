import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";
import AuthShell from "../components/AuthShell";
import { useAuth } from "../context/AuthContext";
import { homePath } from "../utils/store";

export default function Login() {
  const { user, signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={homePath(user.role)} replace />;

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await signIn(email, password); // on success the redirect above takes over
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <div className="login-card">
        <h2>Welcome back</h2>
        <p className="form-subtitle">Sign in to your TenantEase account</p>

        {error && <div className="error-message" role="alert">{error}</div>}

        <form onSubmit={handleLogin}>
          <label htmlFor="email">Email address</label>
          <div className="input-group">
            <Mail size={18} />
            <input id="email" type="email" placeholder="you@example.com" value={email}
              onChange={(e) => setEmail(e.target.value)} required autoComplete="email" disabled={busy} />
          </div>

          <label htmlFor="password">Password</label>
          <div className="input-group">
            <Lock size={18} />
            <input id="password" type={showPassword ? "text" : "password"} placeholder="Enter your password"
              value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" disabled={busy} />
            <button type="button" className="password-toggle" aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <div className="form-options">
            <span />
            <button type="button" className="forgot" onClick={() => alert("Password reset isn't available yet. Ask your property manager for help.")}>
              Forgot password?
            </button>
          </div>

          <button type="submit" className="primary-btn" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        </form>

        <div className="register-text">
          New tenant? <Link to="/register">Create an account</Link>
        </div>
      </div>
    </AuthShell>
  );
}
