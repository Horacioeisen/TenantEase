import { Sparkles, AlertCircle, AlertTriangle } from "lucide-react";

const CATEGORIES = ["Plumbing", "Electrical", "HVAC", "Pest Control", "Noise", "Security", "Cleanliness", "General"];
const PRIORITIES = ["Low", "Medium", "High"];

export default function AiAnalysisCard({ analysis, stale, onChange }) {
  return (
    <div className={`ai-result${stale ? " stale" : ""}`} aria-live="polite">
      <div className="ai-result-head">
        <Sparkles size={16} />
        <strong>AI analysis</strong>
        {stale && (
          <span className="stale-note"><AlertCircle size={14} /> You changed the report. Analyze again to update this.</span>
        )}
      </div>

      {analysis.isMaintenanceIssue === false && (
        <div className="ai-warning" role="alert">
          <AlertTriangle size={16} />
          <div>
            <strong>This doesn't look like a maintenance problem.</strong>
            <p>{analysis.reviewReason || "The photo or text may not match a real issue."} Did you pick the right photo?</p>
          </div>
        </div>
      )}

      {analysis.description && <p className="ai-action"><strong>What the photo shows:</strong> {analysis.description}</p>}
      <p className="ai-summary"><strong>Summary:</strong> {analysis.summary}</p>

      <div className="ai-fields">
        <label>
          Category
          <select className="field" value={analysis.category} onChange={(e) => onChange({ ...analysis, category: e.target.value })}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>
          Priority
          <select className="field" value={analysis.priority} onChange={(e) => onChange({ ...analysis, priority: e.target.value })}>
            {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
          </select>
        </label>
      </div>

      <p className="ai-action"><strong>Suggested next step:</strong> {analysis.suggestedAction}</p>
      {analysis.source === "fallback" && (
        <small className="stale-note"><AlertCircle size={14} /> The AI service is unavailable, so this is a basic keyword estimate.</small>
      )}
      <small className="muted">You can change the category or priority if the AI got it wrong.</small>
    </div>
  );
}