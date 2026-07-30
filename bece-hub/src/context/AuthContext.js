"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase";
import LoadingSpinner from "@/components/LoadingSpinner";

const AuthContext = createContext({
  user: null,
  profile: null,
  loading: true,
  login: async () => {},
  logout: async () => {},
  signup: async () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  const fetchProfile = useCallback(
    async (userId) => {
      const { data, error } = await supabase
        .from("users")
        .select("id, full_name, role, email, whatsapp, approved")
        .eq("id", userId)
        .single();

      if (error) {
        console.error("Error fetching profile:", error.message);
        return null;
      }
      return data;
    },
    [supabase]
  );

  useEffect(() => {
    let isMounted = true;

    async function init() {
      const {
        data: { user: currentUser },
        error,
      } = await supabase.auth.getUser();

      if (error || !currentUser) {
        if (isMounted) {
          setUser(null);
          setProfile(null);
          setLoading(false);
        }
        return;
      }

      const userProfile = await fetchProfile(currentUser.id);

      if (isMounted) {
        setUser(currentUser);
        setProfile(userProfile);
        setLoading(false);
      }
    }

    init();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!isMounted) return;

      if (session?.user) {
        const userProfile = await fetchProfile(session.user.id);
        setUser(session.user);
        setProfile(userProfile);
      } else {
        setUser(null);
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [fetchProfile, supabase]);

  const login = useCallback(
    async (email, password) => {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        return { success: false, error: error.message };
      }

      const userProfile = await fetchProfile(data.user.id);

      if (userProfile && !userProfile.approved) {
        await supabase.auth.signOut();
        return {
          success: false,
          error: "Your account is pending approval. You will receive a WhatsApp message when approved.",
        };
      }

      setUser(data.user);
      setProfile(userProfile);
      return { success: true, profile: userProfile };
    },
    [fetchProfile, supabase]
  );

  const logout = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      return { success: false, error: error.message };
    }
    setUser(null);
    setProfile(null);
    return { success: true };
  }, [supabase]);

  const signup = useCallback(
    async ({ email, password, fullName, role, whatsapp }) => {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName, role, whatsapp },
        },
      });

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, user: data.user };
    },
    [supabase]
  );

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  return (
    <AuthContext.Provider value={{ user, profile, loading, login, logout, signup }}>
      {children}
    </AuthContext.Provider>
  );
}

export default AuthProvider;