import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { CheckCircle2, Clock3, LogOut, RefreshCw, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { AppShell } from "@/components/app-shell";
import { BrandMark } from "@/components/brand";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => { const { data } = await supabase.auth.getUser(); if (!data.user) throw redirect({ to: "/login" }); },
  component: AuthenticatedLayout,
});
function AuthenticatedLayout() {
  const { profile, loading, signOut, refreshProfile } = useAuth();
  if (loading) return <div dir="rtl" className="grid min-h-screen place-items-center premium-gradient"><div className="text-center text-primary-foreground"><BrandMark className="mx-auto size-16 animate-pulse text-primary-foreground" /><div className="mt-5 font-display text-lg font-bold">جملة مارت</div><div className="mt-2 text-xs text-primary-foreground/60">نجهز مساحة عملك...</div></div></div>;
  if (!profile) return <div className="grid min-h-screen place-items-center p-5"><div className="surface-card max-w-md p-8 text-center"><XCircle className="mx-auto mb-4 size-10 text-destructive" /><h1 className="font-display text-lg font-bold">لم نجد ملف الحساب</h1><Button className="mt-5" onClick={() => void signOut()}>تسجيل الخروج</Button></div></div>;
  if (profile.status !== "active") return <div dir="rtl" className="auth-pattern grid min-h-screen place-items-center premium-gradient p-4"><div className="w-full max-w-md rounded-3xl bg-card p-8 text-center shadow-2xl"><div className={`mx-auto grid size-16 place-items-center rounded-2xl ${profile.status === "pending" ? "bg-offer text-offer-foreground" : "bg-destructive/10 text-destructive"}`}>{profile.status === "pending" ? <Clock3 className="size-8" /> : <XCircle className="size-8" />}</div><h1 className="mt-6 font-display text-xl font-bold">{profile.status === "pending" ? "حسابك قيد الاعتماد" : "الحساب غير مفعّل"}</h1><p className="mt-4 text-sm leading-8 text-muted-foreground">{profile.status === "pending" ? "حسابك بانتظار اعتماد إدارة جملة مارت. يمكنك الدخول بعد الاعتماد." : "تم رفض اعتماد هذا الحساب. يمكنك التواصل مع إدارة جملة مارت لمراجعة البيانات."}</p><div className="mt-6 grid grid-cols-2 gap-2"><Button variant="outline" onClick={() => void refreshProfile()}><RefreshCw />تحديث الحالة</Button><Button variant="ghost" onClick={() => void signOut()}><LogOut />تسجيل الخروج</Button></div><div className="mt-6 flex items-center justify-center gap-2 text-[11px] text-muted-foreground"><CheckCircle2 className="size-3.5 text-primary" />تم حفظ بياناتك بنجاح</div></div></div>;
  return <AppShell><Outlet /></AppShell>;
}
