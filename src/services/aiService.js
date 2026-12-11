import { invokeFunction } from "./db";
import { analyze } from "../utils/store";
import { ensureDataUrl, shrinkDataUrl } from "../utils/image";

/**
 * Sends the photos and text to the "analyze-complaint" Supabase edge function (which calls Gemini).
 * Returns { title, description, summary, category, priority, suggestedAction, source: "ai" | "fallback" }.
 * If the AI is unreachable and the tenant typed something, falls back to simple keyword matching.
 */
const ACTIONS = {
  Plumbing: "Send a plumber to inspect the fixture and check for water damage.",
  Electrical: "Send an electrician. Advise the tenant to avoid the affected outlet or fixture.",
  HVAC: "Schedule an HVAC technician to check the unit and filters.",
  "Pest Control": "Book a pest control visit and ask the tenant to note where pests were seen.",
  Noise: "Contact the neighbouring unit and log the incident times.",
  Security: "Inspect the lock or entry point and review recent access logs.",
  Cleanliness: "Arrange cleaning of the common area and check the waste collection schedule.",
  General: "Manager to review the report and decide who should follow up.",
};

/** Makes each photo small enough to send. Small photos are sent as they are. */
async function prepareForAi(photos) {
  const sources = photos.map((p) => (typeof p === "string" ? p : p?.url || p?.src || p?.dataUrl)).filter(Boolean);
  const ready = await Promise.all(
    sources.map(async (src) => {
      try {
        const dataUrl = await ensureDataUrl(src);
        const small = await shrinkDataUrl(dataUrl, { max: 800, quality: 0.7, keepBelow: 1_200_000 });
        return small.length < 3_500_000 ? small : null; // too big and can't be shrunk: skip it
      } catch {
        return null;
      }
    })
  );
  return ready.filter(Boolean);
}

export async function analyzeComplaint({ title = "", description = "", unit = "", photos = [] }) {
  try {
    const smallPhotos = await prepareForAi(photos);
    const data = await invokeFunction("analyze-complaint", { title, description, unit, photos: smallPhotos });
    if (!data?.summary) throw new Error("Empty AI response");
    return { ...data, source: "ai" };
  } catch (err) {
    console.warn("AI analysis unavailable:", err.message);
    if (!title.trim() || !description.trim()) {
      throw new Error("The AI service isn't available right now. Please type a short title and description instead.");
    }
    const { category, priority } = analyze(`${title} ${description}`);
    return {
      title: "", description: "",
      summary: `${category} issue in ${unit || "the unit"}: ${title.trim()}.`,
      category, priority, suggestedAction: ACTIONS[category] || ACTIONS.General, source: "fallback",
    };
  }
}
