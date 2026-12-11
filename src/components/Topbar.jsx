import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import NotificationBell from "./NotificationBell";

export default function Topbar({ title, subtitle }) {
  const { user } = useAuth();
  const initials = user.name.split(" ").map((p) => p[0]).slice(0, 2).join("");

  return (
    <header className="topbar">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="topbar-right">
        <NotificationBell />
        <Link to="/profile" className="user-chip" title="View your profile" aria-label="View your profile">
          <div className="avatar">{initials}</div>
          <div>
            <strong>{user.name}</strong>
            <small>{user.role}</small>
          </div>
        </Link>
      </div>
    </header>
  );
}