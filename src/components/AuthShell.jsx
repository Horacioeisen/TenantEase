import { ShieldCheck, ClipboardList, Bell } from "lucide-react";

export default function AuthShell({ children }) {
  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-brand">
          <div className="logo-icon">T</div>
          <div>
            <h2>TenantEase</h2>
            <p>Tenant Complaint Management</p>
          </div>
        </div>

        <div className="hero-content">
          <h1>Report it once.<br />Watch it get fixed.</h1>
          <p>Submit a complaint, see who is handling it, and follow every update until the work is done.</p>
          <div className="feature-list">
            <div><ShieldCheck size={18} /> Secure complaint management</div>
            <div><ClipboardList size={18} /> Track every ticket from report to repair</div>
            <div><Bell size={18} /> Status updates as they happen</div>
          </div>
        </div>
      </div>

      <div className="auth-right">{children}</div>
    </div>
  );
}
