// Lets a manager add or remove manager/maintenance accounts. Needs the service role key,
// which Supabase provides to edge functions automatically.
// @ts-nocheck
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
    const { data: { user: caller } } = await admin.auth.getUser(token);
    if (!caller) return json({ error: "You are not signed in." }, 401);

    const { data: me } = await admin.from("profiles").select("role").eq("id", caller.id).single();
    if (me?.role !== "manager") return json({ error: "Only managers can manage users." }, 403);

    const body = await req.json();

    if (body.action === "add") {
      const name = String(body.name ?? "").trim();
      const email = String(body.email ?? "").trim().toLowerCase();
      const password = String(body.password ?? "");
      const role = body.role;
      if (!name || !email) return json({ error: "Name and email are required." }, 400);
      if (password.length < 6) return json({ error: "Password must be at least 6 characters." }, 400);
      if (!["manager", "maintenance"].includes(role)) return json({ error: "Role must be manager or maintenance." }, 400);

      const { data, error } = await admin.auth.admin.createUser({
        email, password, email_confirm: true,
        user_metadata: { name }, app_metadata: { role },
      });
      if (error) return json({ error: error.message }, 400);
      return json({ id: data.user.id });
    }

    if (body.action === "remove") {
      const id = String(body.userId ?? "");
      if (id === caller.id) return json({ error: "You can't remove your own account." }, 400);

      const { data: target } = await admin.from("profiles").select("id, name, role").eq("id", id).single();
      if (!target) return json({ error: "That user no longer exists." }, 404);
      if (target.role === "tenant") return json({ error: "Tenant accounts can't be removed here." }, 400);

      if (target.role === "manager") {
        const { count } = await admin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "manager");
        if ((count ?? 0) <= 1) return json({ error: "At least one manager account must remain." }, 400);
      }

      let reassigned = 0;
      if (target.role === "maintenance") {
        const { data: rows } = await admin.from("complaints")
          .update({ assigned_to: null, status: "Pending" })
          .eq("assigned_to", id).in("status", ["Assigned", "In Progress"]).select("id");
        reassigned = rows?.length ?? 0;
      }

      const { error } = await admin.auth.admin.deleteUser(id);
      if (error) return json({ error: error.message }, 400);
      return json({ reassigned });
    }

    return json({ error: "Unknown action." }, 400);
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
