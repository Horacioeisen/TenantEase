import { configProblem } from "../lib/supabase";

export default function SetupNotice() {
  return (
    <div style={{ maxWidth: 560, margin: "12vh auto", padding: 24, fontFamily: "system-ui, sans-serif" }}>
      <h2>Connect your Supabase project</h2>
      {configProblem === "badUrl" ? (
        <p style={{ color: "#b3382c" }}>
          Your <code>VITE_SUPABASE_URL</code> isn't a valid web address. It must start with <code>https://</code> and
          be the exact Project URL from Supabase (Project Settings, then API). No quotes, no spaces, and not the placeholder text.
        </p>
      ) : (
        <p style={{ color: "#5e6f73" }}>
          The app can't find your Supabase settings. Create a file named <code>.env</code> in the project root (next to
          <code> package.json</code>) with:
        </p>
      )}
      <pre style={{ background: "#f4f6f5", padding: 12, borderRadius: 8 }}>
{`VITE_SUPABASE_URL=https://abcdxyz.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-or-publishable-key`}
      </pre>
      <p style={{ color: "#5e6f73" }}>Then stop the dev server and run <code>npm run dev</code> again. See SETUP.md for the full steps.</p>
    </div>
  );
}
