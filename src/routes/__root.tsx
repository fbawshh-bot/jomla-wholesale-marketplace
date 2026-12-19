import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Outlet, Link, createRootRouteWithContext, useRouter, HeadContent, Scripts, type ErrorComponentProps } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { CheckCircle2, Clock3, LogOut, RefreshCw, XCircle } from "lucide-react";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { CartProvider } from "@/hooks/use-cart";
import { AppShell } from "@/components/app-shell";
import { AuthPortal } from "@/components/auth-portal";
import { BrandMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";

function NotFoundComponent() {
  return <div dir="rtl" className="grid min-h-screen place-items-center bg-background px-4"><div className="max-w-md text-center"><BrandMark className="mx-auto mb-6 size-16 text-primary" /><h1 className="font-display text-6xl font-bold">404</h1><h2 className="mt-4 font-display text-xl font-bold">هذه الصفحة غير موجودة</h2><p className="mt-3 text-sm text-muted-foreground">ربما تغير الرابط أو تم نقل الصفحة.</p><Button asChild className="mt-6"><Link to="/">العودة للرئيسية</Link></Button></div></div>;
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error); const router = useRouter();
  useEffect(() => { reportLovableError(error, { boundary: "tanstack_root_error_component" }); }, [error]);
  return <div dir="rtl" className="grid min-h-screen place-items-center bg-background px-4"><div className="max-w-md text-center"><XCircle className="mx-auto mb-5 size-12 text-destructive" /><h1 className="font-display text-xl font-bold">لم نتمكن من تحميل الصفحة</h1><p className="mt-3 text-sm leading-7 text-muted-foreground">حدث خلل غير متوقع. يمكنك إعادة المحاولة أو العودة للرئيسية.</p><div className="mt-6 flex justify-center gap-2"><Button onClick={() => { void router.invalidate(); reset(); }}><RefreshCw />إعادة المحاولة</Button><Button variant="outline" asChild><Link to="/">الرئيسية</Link></Button></div></div></div>;
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [{ charSet: "utf-8" }, { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" }, { title: "جملة مارت | سوق الجملة للأعمال" }, { name: "description", content: "منصة عربية لربط الموردين والمصنعين بالمتاجر وإدارة الطلبات والتوزيع والتحصيل." }, { name: "theme-color", content: "#087f72" }, { name: "author", content: "Jomla Mart" }, { property: "og:title", content: "جملة مارت | سوق الجملة للأعمال" }, { property: "og:description", content: "توريد أذكى، طلبات منظمة، وتوزيع موثوق للمتاجر." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }],
    links: [{ rel: "stylesheet", href: appCss }, { rel: "preconnect", href: "https://fonts.googleapis.com" }, { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" }, { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Noto+Kufi+Arabic:wght@500;600;700&display=swap" }, { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" }, { rel: "manifest", href: "/manifest.webmanifest" }, { rel: "apple-touch-icon", href: "/favicon.svg" }],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return <html lang="ar" dir="rtl"><head><HeadContent /></head><body>{children}<Scripts /></body></html>;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return <QueryClientProvider client={queryClient}><AuthProvider><CartProvider><AppGate><Outlet /></AppGate><Toaster position="top-center" richColors /></CartProvider></AuthProvider></QueryClientProvider>;
}

function AppGate({ children }: { children: ReactNode }) {
  const { user, profile, loading, signOut, refreshProfile } = useAuth();
  if (loading) return <div dir="rtl" className="grid min-h-screen place-items-center premium-gradient"><div className="text-center text-primary-foreground"><BrandMark className="mx-auto size-16 animate-pulse text-primary-foreground" /><div className="mt-5 font-display text-lg font-bold">جملة مارت</div><div className="mt-2 text-xs text-primary-foreground/60">نجهز مساحة عملك...</div></div></div>;
  if (!user) return <AuthPortal />;
  if (!profile) return <div dir="rtl" className="grid min-h-screen place-items-center bg-background p-5"><div className="surface-card max-w-md p-8 text-center"><XCircle className="mx-auto mb-4 size-10 text-destructive" /><h1 className="font-display text-lg font-bold">لم نجد ملف الحساب</h1><p className="mt-3 text-sm text-muted-foreground">يرجى تسجيل الخروج ثم إنشاء حساب جديد.</p><Button className="mt-5" onClick={() => void signOut()}>تسجيل الخروج</Button></div></div>;
  if (profile.status !== "active") return <div dir="rtl" className="auth-pattern grid min-h-screen place-items-center premium-gradient p-4"><div className="w-full max-w-md rounded-3xl bg-card p-8 text-center shadow-2xl"><div className={`mx-auto grid size-16 place-items-center rounded-2xl ${profile.status === "pending" ? "bg-offer text-offer-foreground" : "bg-destructive/10 text-destructive"}`}>{profile.status === "pending" ? <Clock3 className="size-8" /> : <XCircle className="size-8" />}</div><h1 className="mt-6 font-display text-xl font-bold">{profile.status === "pending" ? "حسابك قيد الاعتماد" : "الحساب غير مفعّل"}</h1><p className="mt-4 text-sm leading-8 text-muted-foreground">{profile.status === "pending" ? "حسابك بانتظار اعتماد إدارة جملة مارت. يمكنك الدخول بعد الاعتماد." : "تم رفض اعتماد هذا الحساب. يمكنك التواصل مع إدارة جملة مارت لمراجعة البيانات."}</p><div className="mt-6 grid grid-cols-2 gap-2"><Button variant="outline" onClick={() => void refreshProfile()}><RefreshCw />تحديث الحالة</Button><Button variant="ghost" onClick={() => void signOut()}><LogOut />تسجيل الخروج</Button></div><div className="mt-6 flex items-center justify-center gap-2 text-[11px] text-muted-foreground"><CheckCircle2 className="size-3.5 text-primary" />تم حفظ بياناتك بنجاح</div></div></div>;
  return <AppShell>{children}</AppShell>;
}
