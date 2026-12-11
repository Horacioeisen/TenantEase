import { createClient } from "@supabase/supabase-js";

const url = (import.meta.env.VITE_SUPABASE_URL || "").trim();
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY || "").trim();

const validUrl = /^https?:\/\/[^\s"']+$/.test(url) && !/your-project/i.test(url);

/** "missing" (no .env values), "badUrl" (not a real URL), or null when everything looks right. */
export const configProblem = !url || !key ? "missing" : !validUrl ? "badUrl" : null;
export const isConfigured = configProblem === null;

// Placeholders keep the app from crashing; SetupNotice explains what to fix.
export const supabase = createClient(isConfigured ? url : "http://localhost:54321", isConfigured ? key : "missing-key");
