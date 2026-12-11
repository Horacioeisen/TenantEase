import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { supabase, isConfigured } from "../lib/supabase";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

const toUser = (p) => ({ id: p.id, name: p.name, email: p.email, role: p.role, unit: p.unit || "", phone: p.phone || "" });

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(isConfigured);

  const loadProfile = useCallback(async (authUser) => {
    if (!authUser) { setUser(null); return null; }
    const { data, error } = await supabase.from("profiles").select("*").eq("id", authUser.id).single();
    if (error || !data) { setUser(null); return null; }
    const u = toUser(data);
    setUser(u);
    return u;
  }, []);

  useEffect(() => {
    if (!isConfigured) return;
    let active = true;
    const minDelay = new Promise((r) => setTimeout(r, 900)); // lets the loading screen show properly

    (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        await loadProfile(data.session?.user);
      } catch (e) {
        console.error("Could not restore session", e);
      }
      await minDelay;
      if (active) setLoading(false);
    })();

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") setUser(null);
      else if (event === "SIGNED_IN" || event === "USER_UPDATED") setTimeout(() => loadProfile(session?.user), 0);
    });
    return () => { active = false; sub.subscription.unsubscribe(); };
  }, [loadProfile]);

  const signIn = useCallback(async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      throw new Error(error.message === "Invalid login credentials" ? "Email or password is incorrect. Check them and try again." : error.message);
    }
    const u = await loadProfile(data.user);
    if (!u) {
      await supabase.auth.signOut();
      throw new Error("Your account has no profile yet. Ask your manager for help.");
    }
    return u;
  }, [loadProfile]);

  const signUp = useCallback(async ({ name, email, password, unit }) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(), password, options: { data: { name: name.trim(), unit: unit.trim() } },
    });
    if (error) throw new Error(error.message);
    if (data.session) await loadProfile(data.user);
    return { needsConfirmation: !data.session };
  }, [loadProfile]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
  }, []);

  const updateProfile = useCallback(async ({ name, phone, unit }) => {
    const patch = { name: name.trim(), phone: (phone || "").trim() };
    if (user.role === "tenant") patch.unit = (unit || "").trim();
    const { data, error } = await supabase.from("profiles").update(patch).eq("id", user.id).select().single();
    if (error) throw new Error(error.message);
    setUser(toUser(data));
  }, [user]);

  const changePassword = useCallback(async (current, next) => {
    const { error: authError } = await supabase.auth.signInWithPassword({ email: user.email, password: current });
    if (authError) throw new Error("Your current password is incorrect.");
    const { error } = await supabase.auth.updateUser({ password: next });
    if (error) throw new Error(error.message);
  }, [user]);

  const value = useMemo(
    () => ({ user, loading, signIn, signUp, signOut, updateProfile, changePassword }),
    [user, loading, signIn, signUp, signOut, updateProfile, changePassword]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
