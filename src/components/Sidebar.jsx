import { NavLink, useNavigate } from "react-router-dom";
import { LayoutDashboard, PlusCircle, Wrench, LogOut, BarChart3, Users, UserCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const LINKS = {
  tenant: [
    { to: "/tenant-dashboard", label: "My complaints", icon: LayoutDashboard },
    { to: "/submit-complaint", label: "New complaint", icon: PlusCircle },
  ],
  manager: [
    { to: "/manager-dashboard", label: "Complaint queue", icon: LayoutDashboard },
    { to: "/manager-analytics", label: "Analytics", icon: BarChart3 },
    { to: "/manager-users", label: "User management", icon: Users },
  ],
  maintenance: [{ to: "/maintenance-dashboard", label: "My tasks", icon: Wrench }],
};

export default function Sidebar({ role }) {
  const navigate = useNavigate();
  const { signOut } = useAuth();

  const logout = async () => {
    await signOut();
    navigate("/", { replace: true });
  };

  return (
    <aside className="sidebar">
      <div className="auth-brand">
        <div className="logo-icon">T</div>
        <div><h2>TenantEase</h2></div>
      </div>

      <nav>
        {LINKS[role].map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
            <Icon size={18} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <NavLink to="/profile" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
        <UserCircle size={18} />
        <span>My profile</span>
      </NavLink>

      <button className="nav-link logout" onClick={logout}>
        <LogOut size={18} />
        <span>Sign out</span>
      </button>
    </aside>
  );
}
