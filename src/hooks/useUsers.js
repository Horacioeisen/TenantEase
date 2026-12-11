import { useState, useCallback, useEffect } from "react";
import { fetchProfiles } from "../services/db";

export default function useUsers(enabled = true) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(enabled);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    try {
      setUsers(await fetchProfiles());
    } catch (e) {
      console.error("Could not load users", e);
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => { refresh(); }, [refresh]);

  return { users, loading, refresh };
}
