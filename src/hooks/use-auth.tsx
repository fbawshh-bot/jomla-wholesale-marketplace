import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { phoneEmail, type Profile, type Role } from "@/lib/marketplace";

export interface RegistrationInput {
  fullName: string;
  phone: string;
  password: string;
  accountType: Exclude<Role, "admin">;
  governorate: string;
  city: string;
  district: string;
  street: string;
  businessActivity: string;
}

interface AuthContextValue {
  user: User | null;
  profile: Profile | null;
  role: Role | null;
  loading: boolean;
  signIn: (phone: string, password: string) => Promise<void>;
  register: (input: RegistrationInput) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updatePassword: (currentPassword: string, password: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAccount = useCallback(async (nextUser: User | null) => {
    if (!nextUser) {
      setUser(null); setProfile(null); setRole(null); setLoading(false); return;
    }
    setLoading(true);
    const [profileResult, roleResult] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", nextUser.id).single(),
      supabase.from("user_roles").select("role").eq("user_id", nextUser.id).limit(1).maybeSingle(),
    ]);
    setUser(nextUser);
    setProfile((profileResult.data as Profile | null) ?? null);
    setRole((roleResult.data?.role as Role | undefined) ?? null);
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => { if (active) void loadAccount(data.user); });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) { setUser(null); setProfile(null); setRole(null); setLoading(false); }
    });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, [loadAccount]);

  const signIn = useCallback(async (phone: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email: phoneEmail(phone), password });
    if (error) throw new Error("رقم الهاتف أو كلمة المرور غير صحيحة");
    await loadAccount(data.user);
  }, [loadAccount]);

  const register = useCallback(async (input: RegistrationInput) => {
    const { data, error } = await supabase.auth.signUp({
      email: phoneEmail(input.phone), password: input.password,
      options: {
        emailRedirectTo: window.location.origin,
        data: {
          full_name: input.fullName, phone: input.phone.replace(/\D/g, ""), account_type: input.accountType,
          governorate: input.governorate, city: input.city, district: input.district,
          street: input.street, business_activity: input.businessActivity,
        },
      },
    });
    if (error) throw new Error(error.message.includes("already") ? "رقم الهاتف مسجل مسبقاً" : "تعذر إنشاء الحساب. تحقق من البيانات وحاول مجدداً.");
    await loadAccount(data.user);
  }, [loadAccount]);

  const signOut = useCallback(async () => { await supabase.auth.signOut(); setUser(null); setProfile(null); setRole(null); }, []);
  const refreshProfile = useCallback(async () => { if (user) await loadAccount(user); }, [loadAccount, user]);
  const updatePassword = useCallback(async (currentPassword: string, password: string) => {
    const { error } = await supabase.auth.updateUser({ password, current_password: currentPassword });
    if (error) throw new Error("تعذر تحديث كلمة المرور. تأكد من كلمة المرور الحالية.");
  }, []);

  const value = useMemo(() => ({ user, profile, role, loading, signIn, register, signOut, refreshProfile, updatePassword }), [user, profile, role, loading, signIn, register, signOut, refreshProfile, updatePassword]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
}
