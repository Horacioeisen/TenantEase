import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, Loader2 } from "lucide-react";
import Layout from "../components/Layout";
import PhotoUploader from "../components/PhotoUploader";
import AiAnalysisCard from "../components/AiAnalysisCard";
import ConfirmDialog from "../components/ConfirmDialog";
import { useToast } from "../components/Toast";
import useComplaints from "../hooks/useComplaints";
import { analyzeComplaint } from "../services/aiService";
import { useAuth } from "../context/AuthContext";

export default function SubmitComplaint() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const { addComplaint } = useComplaints();

  const [form, setForm] = useState({ title: "", unit: user.unit || "", description: "" });
  const [photos, setPhotos] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [stale, setStale] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [review, setReview] = useState(null); // set when the AI doubts this is a real maintenance problem

  const busy = analyzing || submitting;
  const hasText = form.title.trim() && form.description.trim().length >= 10;
  const canAnalyze = photos.length > 0 || hasText;

  const set = (k) => (e) => {
    setForm({ ...form, [k]: e.target.value });
    if (analysis) setStale(true);
  };
  const changePhotos = (next) => {
    setPhotos(next);
    if (analysis) setStale(true);
  };

  const runAnalysis = async () => {
    setAnalyzing(true);
    try {
      const result = await analyzeComplaint({ ...form, photos });
      setAnalysis(result);
      setStale(false);
      // Fill in the title and details if the tenant left them empty
      setForm((f) => ({
        ...f,
        title: f.title.trim() ? f.title : result.title || "",
        description: f.description.trim() ? f.description : result.description || "",
      }));
      return result;
    } catch (err) {
      toast(err.message || "AI analysis failed. You can still submit your complaint.", "error");
      return null;
    } finally {
      setAnalyzing(false);
    }
  };

  const send = async (payload) => {
    setSubmitting(true);
    try {
      const complaint = await addComplaint(payload, user);
      toast(`Complaint ${complaint.id} submitted`);
      navigate(`/complaint/${complaint.id}`, { replace: true });
    } catch (err) {
      toast(err.message || "Couldn't submit your complaint. Try again.", "error");
      setSubmitting(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    // Analyze automatically if the tenant skipped it or changed the report afterwards
    const result = analysis && !stale ? analysis : await runAnalysis();

    const payload = {
      ...form,
      title: form.title.trim() || result?.title || "",
      description: form.description.trim() || result?.description || "",
      photos,
      analysis: result,
    };
    if (!payload.title || !payload.description) {
      toast("Please add a short title and description, or try the AI again.", "error");
      setSubmitting(false);
      return;
    }

    // If the AI doubts this is a real problem, ask before sending it to the manager
    if (result?.isMaintenanceIssue === false) {
      setReview({ payload, reason: result.reviewReason });
      setSubmitting(false);
      return;
    }
    await send(payload);
  };

  return (
    <Layout title="New complaint" subtitle="Add a photo and let the AI describe and sort the problem">
      <form className="panel form-panel" onSubmit={submit}>
        <label>Photos <span className="optional">(the AI reads these to describe the problem)</span></label>
        <PhotoUploader photos={photos} onChange={changePhotos} disabled={busy} />

        <label htmlFor="title">What's the problem? {photos.length > 0 && <span className="optional">(the AI can fill this in)</span>}</label>
        <input id="title" className="field" placeholder="e.g. Bathroom faucet won't stop dripping" value={form.title}
          onChange={set("title")} required={photos.length === 0} maxLength={100} disabled={busy} />

        <label htmlFor="unit">Where is it?</label>
        <input id="unit" className="field" placeholder="Unit and room, e.g. Unit 4B, bathroom" value={form.unit}
          onChange={set("unit")} required disabled={busy} />

        <label htmlFor="description">Details {photos.length > 0 && <span className="optional">(the AI can fill this in)</span>}</label>
        <textarea id="description" className="field" rows={5} value={form.description} onChange={set("description")}
          placeholder="When did it start? How bad is it? Anything we should know before visiting?"
          required={photos.length === 0} minLength={10} disabled={busy} />

        <div className="ai-bar">
          <button type="button" className="ai-btn" onClick={runAnalysis} disabled={!canAnalyze || busy}>
            {analyzing ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />}
            {analyzing ? "Analyzing…" : analysis ? "Analyze again" : "Analyze with AI"}
          </button>
          {!analysis && <span className="muted">Add a photo, then let the AI write the description, category and priority.</span>}
        </div>

        {analysis && <AiAnalysisCard analysis={analysis} stale={stale} onChange={setAnalysis} />}

        <div className="form-actions">
          <button type="button" className="secondary-btn" onClick={() => navigate("/tenant-dashboard")} disabled={busy}>Cancel</button>
          <button type="submit" className="primary-btn compact" disabled={busy}>
            {submitting ? "Submitting…" : "Submit complaint"}
          </button>
        </div>

        {review && (
          <ConfirmDialog title="Is this the right photo?" confirmLabel="Submit anyway"
            onConfirm={() => { const p = review.payload; setReview(null); send(p); }} onCancel={() => setReview(null)}>
            <p>{review.reason || "This doesn't look like a maintenance problem."}</p>
            <p>If you picked the wrong photo, go back and change it. If this is a real problem, submit anyway and the manager will take a look.</p>
          </ConfirmDialog>
        )}
      </form>
    </Layout>
  );
}