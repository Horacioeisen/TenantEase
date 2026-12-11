import { supabase } from "../lib/supabase";

const SELECT =
  "*, assignee:profiles!complaints_assigned_to_fkey(id,name), " +
  "activity:complaint_activity(created_at,actor_name,text), " +
  "comments:complaint_comments(created_at,author_name,author_role,text)";

const check = (error) => { if (error) throw new Error(error.message); };
const rowId = (ticket) => Number(String(ticket).replace(/\D/g, ""));
const byDate = (a, b) => new Date(a.at) - new Date(b.at);

/** Turns a database row into the shape the pages use. */
export function mapComplaint(r) {
  return {
    id: `TKT-${r.id}`,
    title: r.title, description: r.description, unit: r.unit, category: r.category, priority: r.priority, status: r.status,
    tenantId: r.tenant_id, tenantName: r.tenant_name, tenantEmail: r.tenant_email,
    assignedToId: r.assigned_to || null, assignedTo: r.assignee?.name || "",
    photos: r.photos || [], aiDescription: r.ai_description || "", aiSummary: r.ai_summary || "", needsReview: Boolean(r.needs_review), reviewReason: r.review_reason || "", suggestedAction: r.suggested_action || "",
    createdAt: r.created_at, updatedAt: r.updated_at, resolvedAt: r.resolved_at,
    comments: (r.comments || []).map((m) => ({ at: m.created_at, by: m.author_name, role: m.author_role, text: m.text })).sort(byDate),
    activity: (r.activity || []).map((a) => ({ at: a.created_at, by: a.actor_name, text: a.text })).sort(byDate),
  };
}

export async function fetchComplaints() {
  const { data, error } = await supabase.from("complaints").select(SELECT).order("created_at", { ascending: false });
  check(error);
  return data.map(mapComplaint);
}

async function uploadPhotos(dataUrls, userId) {
  const urls = [];
  for (const dataUrl of dataUrls) {
    const blob = await (await fetch(dataUrl)).blob();
    const path = `${userId}/${crypto.randomUUID()}.jpg`;
    const { error } = await supabase.storage.from("complaint-photos").upload(path, blob, { contentType: "image/jpeg" });
    check(error);
    urls.push(supabase.storage.from("complaint-photos").getPublicUrl(path).data.publicUrl);
  }
  return urls;
}

export async function createComplaint({ title, description, unit, photos = [], analysis }, user) {
  const urls = await uploadPhotos(photos, user.id);
  const { data, error } = await supabase.from("complaints").insert({
    title: title.trim(), description: description.trim(), unit: unit.trim(),
    category: analysis?.category || "General", priority: analysis?.priority || "Medium",
    tenant_id: user.id, tenant_name: user.name, tenant_email: user.email,
    photos: urls, ai_description: analysis?.description || null, ai_summary: analysis?.summary || null,
    needs_review: analysis?.isMaintenanceIssue === false,
    review_reason: analysis?.isMaintenanceIssue === false ? analysis.reviewReason || null : null, suggested_action: analysis?.suggestedAction || null,
  }).select().single();
  check(error);
  return mapComplaint(data);
}

/** changes: { status?, assignedToId?, needsReview? }. The database decides what each role may change. */
export async function updateComplaint(ticket, changes) {
  const patch = {};
  if ("status" in changes) patch.status = changes.status;
  if ("assignedToId" in changes) patch.assigned_to = changes.assignedToId || null;
  if ("needsReview" in changes) patch.needs_review = Boolean(changes.needsReview);
  const { data, error } = await supabase.from("complaints").update(patch).eq("id", rowId(ticket)).select("id");
  check(error);
  if (!data?.length) throw new Error("You don't have permission to change this complaint.");
}

export async function addComment(ticket, text) {
  const { error } = await supabase.from("complaint_comments").insert({ complaint_id: rowId(ticket), text: text.trim() });
  if (error?.code === "42501") throw new Error("This complaint is closed, so new messages can't be sent.");
  check(error);
}

/** Pulls the storage path out of a public photo link. */
const photoPath = (url) => {
  const m = String(url).match(/\/complaint-photos\/([^?]+)/);
  return m ? decodeURIComponent(m[1]) : null;
};

/** Deletes a closed complaint (managers only). Its messages and history go with it; photo files are cleaned up too. */
export async function deleteComplaint(ticket, photos = []) {
  const { data, error } = await supabase.from("complaints").delete().eq("id", rowId(ticket)).select("id");
  check(error);
  if (!data?.length) throw new Error("Only a manager can delete a closed complaint.");
  const paths = photos.map(photoPath).filter(Boolean);
  if (paths.length) await supabase.storage.from("complaint-photos").remove(paths); // best effort
}

export async function fetchProfiles() {
  const { data, error } = await supabase.from("profiles").select("*").order("name");
  check(error);
  return data.map((p) => ({ id: p.id, name: p.name, email: p.email, role: p.role, unit: p.unit || "", phone: p.phone || "", createdAt: p.created_at }));
}

/** Calls an edge function and surfaces the server's own error message. */
export async function invokeFunction(name, body) {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    let message = error.message;
    try { const j = await error.context.json(); if (j?.error) message = j.error; } catch { /* keep default */ }
    throw new Error(message);
  }
  return data;
}

export const addUser = (form) => invokeFunction("manage-users", { action: "add", ...form });
export const removeUser = (userId) => invokeFunction("manage-users", { action: "remove", userId });