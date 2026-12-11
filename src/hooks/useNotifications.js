import { useState, useCallback, useEffect } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";

/** The signed-in user's notifications. New ones arrive live and pop up as a toast. */
export default function useNotifications() {
  const { user } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState([]);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(30);
    if (!error && data) setItems(data);
  }, []);

  useEffect(() => {
    if (!user) return;
    load();
    const filter = `user_id=eq.${user.id}`;
    const channel = supabase
      .channel(`notifications-${user.id}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter }, (payload) => {
        setItems((prev) => [payload.new, ...prev.filter((n) => n.id !== payload.new.id)].slice(0, 30));
        toast(payload.new.message, "info");
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "notifications", filter }, (payload) => {
        setItems((prev) => prev.map((n) => (n.id === payload.new.id ? payload.new : n)));
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user?.id, load, toast]);

  const markRead = useCallback(async (id) => {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    await supabase.from("notifications").update({ is_read: true }).eq("id", id);
  }, []);

  const markAllRead = useCallback(async () => {
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await supabase.from("notifications").update({ is_read: true }).eq("is_read", false);
  }, []);

  return { items, unread: items.filter((n) => !n.is_read).length, markRead, markAllRead };
}