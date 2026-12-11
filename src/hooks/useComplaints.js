import { useState, useCallback, useEffect } from "react";
import { supabase } from "../lib/supabase";
import * as db from "../services/db";

export default function useComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      setComplaints(await db.fetchComplaints());
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Load once, then reload whenever anyone changes a complaint (Supabase realtime).
  useEffect(() => {
    refresh();
    let timer;
    const soon = () => { clearTimeout(timer); timer = setTimeout(refresh, 250); };
    const channel = supabase
      .channel(`complaints-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "complaints" }, soon)
      .on("postgres_changes", { event: "*", schema: "public", table: "complaint_activity" }, soon)
      .on("postgres_changes", { event: "*", schema: "public", table: "complaint_comments" }, soon)
      .subscribe();
    return () => { clearTimeout(timer); supabase.removeChannel(channel); };
  }, [refresh]);

  const addComplaint = useCallback(async (form, user) => {
    const created = await db.createComplaint(form, user);
    await refresh();
    return created;
  }, [refresh]);

  const updateComplaint = useCallback(async (id, changes) => {
    await db.updateComplaint(id, changes);
    await refresh();
  }, [refresh]);

  const addComment = useCallback(async (id, text) => {
    await db.addComment(id, text);
    await refresh();
  }, [refresh]);

  const deleteComplaint = useCallback(async (id, photos) => {
    await db.deleteComplaint(id, photos);
    await refresh();
  }, [refresh]);

  return { complaints, loading, error, addComplaint, updateComplaint, addComment, deleteComplaint, refresh };
}