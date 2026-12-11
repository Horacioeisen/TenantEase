import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck } from "lucide-react";
import useNotifications from "../hooks/useNotifications";
import { fmt } from "../utils/store";

export default function NotificationBell() {
  const navigate = useNavigate();
  const { items, unread, markRead, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    const close = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, []);

  const openItem = (n) => {
    if (!n.is_read) markRead(n.id);
    setOpen(false);
    if (n.complaint_id) navigate(`/complaint/TKT-${n.complaint_id}`);
  };

  return (
    <div className="bell" ref={box}>
      <button type="button" className="bell-btn" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
        aria-expanded={open} onClick={() => setOpen(!open)}>
        <Bell size={20} />
        {unread > 0 && <span className="bell-badge">{unread > 99 ? "99+" : unread}</span>}
      </button>

      {open && (
        <div className="bell-panel" role="dialog" aria-label="Notifications">
          <div className="bell-head">
            <strong>Notifications</strong>
            <button type="button" onClick={markAllRead} disabled={unread === 0}><CheckCheck size={14} /> Mark all read</button>
          </div>
          {items.length === 0 ? (
            <p className="bell-empty">You're all caught up.</p>
          ) : (
            <ul>
              {items.map((n) => (
                <li key={n.id}>
                  <button type="button" className={n.is_read ? "" : "unread"} onClick={() => openItem(n)}>
                    <span>{n.message}</span>
                    <small>{fmt(n.created_at)}</small>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}