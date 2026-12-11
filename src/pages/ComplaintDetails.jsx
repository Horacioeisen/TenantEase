import { useState } from "react";
import { useNavigate, useParams, Navigate } from "react-router-dom";
import { ArrowLeft, Send, Play, CheckCircle, RotateCcw, XCircle, Sparkles, AlertTriangle, Trash2, Lock } from "lucide-react";
import Layout from "../components/Layout";
import StatusBadge from "../components/StatusBadge";
import PriorityBadge from "../components/PriorityBadge";
import LoadingScreen from "../components/LoadingScreen";
import ConfirmDialog from "../components/ConfirmDialog";
import { useToast } from "../components/Toast";
import useComplaints from "../hooks/useComplaints";
import useUsers from "../hooks/useUsers";
import { useAuth } from "../context/AuthContext";
import { fmt, homePath } from "../utils/store";

export default function ComplaintDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const { complaints, updateComplaint, addComment, deleteComplaint, loading } = useComplaints();
  const { users } = useUsers(user.role === "manager");
  const [message, setMessage] = useState("");
  const [zoom, setZoom] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const c = complaints.find((x) => x.id === id);
  if (loading) return <Layout title="Complaint"><LoadingScreen inline label="Loading complaint" /></Layout>;
  if (!c) return <Navigate to={homePath(user.role)} replace />;

  const act = async (changes, note) => {
    try { await updateComplaint(c.id, changes); toast(note); } catch (err) { toast(err.message, "error"); }
  };

  const send = async (e) => {
    e.preventDefault();
    if (!message.trim() || c.status === "Closed") return;
    try { await addComment(c.id, message); setMessage(""); } catch (err) { toast(err.message, "error"); }
  };

  const assign = (assigneeId) => {
    const person = users.find((u) => u.id === assigneeId);
    return act({ assignedToId: assigneeId || null }, person ? `Assigned to ${person.name}` : "Unassigned");
  };

  const remove = async () => {
    setDeleting(false);
    try {
      await deleteComplaint(c.id, c.photos);
      toast(`${c.id} deleted`);
      navigate("/manager-dashboard", { replace: true });
    } catch (err) {
      toast(err.message, "error");
    }
  };

  const timeline = [...(c.activity || [])].reverse();

  return (
    <Layout title={c.title} subtitle={`${c.id} · ${c.unit}`}>
      <button className="back-link" onClick={() => navigate(-1)}><ArrowLeft size={16} /> Back</button>

      <div className="detail-grid">
        <div className="detail-main">
          <div className="panel">
            <div className="detail-badges">
              <StatusBadge status={c.status} />
              <PriorityBadge priority={c.priority} />
              <span className="ai-tag">{c.category}</span>
              {c.needsReview && user.role === "manager" && <span className="review-tag">Needs review</span>}
            </div>
            <p className="detail-desc">{c.description}</p>

            {c.needsReview && user.role === "manager" && (
              <div className="ai-warning">
                <AlertTriangle size={16} />
                <div>
                  <strong>The AI thinks this may not be a real maintenance problem.</strong>
                  <p>{c.reviewReason || "Please check the photo and details."}</p>
                  <button type="button" className="small-btn" onClick={() => act({ needsReview: false }, "Marked as reviewed")}>Mark as reviewed</button>
                </div>
              </div>
            )}

            {c.photos?.length > 0 && (
              <ul className="photo-grid view">
                {c.photos.map((src, i) => (
                  <li key={i}><button type="button" onClick={() => setZoom(src)} aria-label={`View photo ${i + 1}`}><img src={src} alt={`Photo ${i + 1}`} /></button></li>
                ))}
              </ul>
            )}

            {(c.aiSummary || c.aiDescription) && (
              <div className="ai-result">
                <div className="ai-result-head"><Sparkles size={16} /><strong>AI analysis</strong></div>
                {c.aiDescription && <p className="ai-action"><strong>What the photo shows:</strong> {c.aiDescription}</p>}
                {c.aiSummary && <p className="ai-summary"><strong>Summary:</strong> {c.aiSummary}</p>}
                {c.suggestedAction && <p className="ai-action"><strong>Suggested next step:</strong> {c.suggestedAction}</p>}
              </div>
            )}

            <dl className="detail-facts">
              <div><dt>Submitted by</dt><dd>{c.tenantName}</dd></div>
              <div><dt>Submitted</dt><dd>{fmt(c.createdAt)}</dd></div>
              <div><dt>Assigned to</dt><dd>{c.assignedTo || "Nobody yet"}</dd></div>
            </dl>

            <div className="detail-actions">
              {user.role === "manager" && c.status !== "Closed" && (
                <>
                  {c.status !== "Resolved" && (
                    <select className="field assign-select" value={c.assignedToId || ""} onChange={(e) => assign(e.target.value)} aria-label="Assign to">
                      <option value="">Unassigned</option>
                      {users.filter((u) => u.role === "maintenance").map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  )}
                  <button className="secondary-btn" onClick={() => act({ status: "Closed" }, "Ticket closed")}><XCircle size={16} /> Close ticket</button>
                </>
              )}
              {user.role === "manager" && c.status === "Closed" && (
                <button type="button" className="secondary-btn danger" onClick={() => setDeleting(true)}><Trash2 size={16} /> Delete complaint</button>
              )}
              {user.role === "maintenance" && c.status === "Assigned" && (
                <button className="primary-btn compact" onClick={() => act({ status: "In Progress" }, "Work started")}><Play size={16} /> Start work</button>
              )}
              {user.role === "maintenance" && c.status === "In Progress" && (
                <button className="primary-btn compact" onClick={() => act({ status: "Resolved" }, "Work completed")}><CheckCircle size={16} /> Mark complete</button>
              )}
              {user.role === "tenant" && c.status === "Resolved" && (
                <>
                  <button className="primary-btn compact" onClick={() => act({ status: "Closed" }, "Tenant confirmed the fix")}><CheckCircle size={16} /> Confirm it's fixed</button>
                  <button className="secondary-btn" onClick={() => act({ status: c.assignedTo ? "Assigned" : "Pending" }, "Tenant reopened the complaint")}><RotateCcw size={16} /> Not fixed, reopen</button>
                </>
              )}
            </div>
          </div>

          <div className="panel">
            <h3>Messages</h3>
            <div className="comments">
              {(c.comments || []).length === 0 && <p className="muted">No messages yet. Use this space to share updates or ask questions.</p>}
              {(c.comments || []).map((m, i) => (
                <div key={i} className={`comment${m.by === user.name ? " mine" : ""}`}>
                  <strong>{m.by} <small>{m.role} · {fmt(m.at)}</small></strong>
                  <p>{m.text}</p>
                </div>
              ))}
            </div>
            {c.status === "Closed" ? (
              <p className="closed-note"><Lock size={14} /> This complaint is closed. Messages are turned off.</p>
            ) : (
              <form className="comment-form" onSubmit={send}>
                <input className="field" placeholder="Write a message" value={message} onChange={(e) => setMessage(e.target.value)} aria-label="Message" />
                <button type="submit" className="primary-btn compact" disabled={!message.trim()}><Send size={16} /> Send</button>
              </form>
            )}
          </div>
        </div>

        <aside className="panel">
          <h3>History</h3>
          <ol className="timeline">
            {timeline.map((a, i) => (
              <li key={i}>
                <strong>{a.text}</strong>
                <small>{a.by} · {fmt(a.at)}</small>
              </li>
            ))}
          </ol>
        </aside>
      </div>
      {deleting && (
        <ConfirmDialog title={`Delete ${c.id}?`} confirmLabel="Delete complaint" danger onConfirm={remove} onCancel={() => setDeleting(false)}>
          <p>This permanently deletes the complaint, its messages, history and photos. This can't be undone.</p>
        </ConfirmDialog>
      )}
      {zoom && <div className="lightbox" onClick={() => setZoom(null)} role="dialog" aria-label="Photo preview"><img src={zoom} alt="Full size" /></div>}
    </Layout>
  );
}