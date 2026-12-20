import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Outlet, Link, createRootRouteWithContext, useRouter, HeadContent, Scripts, type ErrorComponentProps } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { RefreshCw, XCircle } from "lucide-react";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { CartProvider } from "@/hooks/use-cart";
import { BrandMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";

function NotFoundComponent() {
  return <div dir="rtl" className="grid min-h-screen place-items-center bg-background px-4"><div className="max-w-md text-center"><BrandMark className="mx-auto mb-6 size-16 text-primary" /><h1 className="font-display text-6xl font-bold">404</h1><h2 className="mt-4 font-display text-xl font-bold">هذه الصفحة غير موجودة</h2><p className="mt-3 text-sm text-muted-foreground">ربما تغير الرابط أو تم نقل الصفحة.</p><Button asChild className="mt-6"><Link to="/">العودة للرئيسية</Link></Button></div></div>;
}
function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error); const router = useRouter(); useEffect(() => { reportLovableError(error, { boundary: "tanstack_root_error_component" }); }, [error]);
  return <div dir="rtl" className="grid min-h-screen place-items-center bg-background px-4"><div className="max-w-md text-center"><XCircle className="mx-auto mb-5 size-12 text-destructive" /><h1 className="font-display text-xl font-bold">لم نتمكن من تحميل الصفحة</h1><p className="mt-3 text-sm leading-7 text-muted-foreground">حدث خلل غير متوقع. يمكنك إعادة المحاولة أو العودة للرئيسية.</p><div className="mt-6 flex justify-center gap-2"><Button onClick={() => { void router.invalidate(); reset(); }}><RefreshCw />إعادة المحاولة</Button><Button variant="outline" asChild><Link to="/">الرئيسية</Link></Button></div></div></div>;
}
export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({ meta: [{ charSet: "utf-8" }, { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" }, { title: "جملة مارت | سوق الجملة للأعمال" }, { name: "description", content: "أول منصة إلكترونية B2B في اليمن تربط الموردين والمصنعين والأسر المنتجة بالتجار." }, { name: "theme-color", content: "#162436" }, { name: "author", content: "Jomla Mart" }, { property: "og:title", content: "جملة مارت | سوق الجملة للأعمال" }, { property: "og:description", content: "توريد أذكى، طلبات منظمة، وتوزيع موثوق للمتاجر." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }], links: [{ rel: "stylesheet", href: appCss }, { rel: "preconnect", href: "https://fonts.googleapis.com" }, { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" }, { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Noto+Kufi+Arabic:wght@500;600;700&display=swap" }, { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" }, { rel: "manifest", href: "/manifest.webmanifest" }, { rel: "apple-touch-icon", href: "/favicon.svg" }] }),
  shellComponent: RootShell, component: RootComponent, notFoundComponent: NotFoundComponent, errorComponent: ErrorComponent,
});
function RootShell({ children }: { children: ReactNode }) { return <html lang="ar" dir="rtl"><head><HeadContent /></head><body>{children}<Scripts /></body></html>; }
function RootComponent() { const { queryClient } = Route.useRouteContext(); return <QueryClientProvider client={queryClient}><AuthProvider><AuthEvents /><CartProvider><Outlet /><Toaster position="top-center" richColors /></CartProvider></AuthProvider></QueryClientProvider>; }
function AuthEvents() {
  const router = useRouter(); const queryClient = useQueryClient(); const { syncSession } = useAuth();
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      if (event === "SIGNED_OUT") { void syncSession(null); queryClient.clear(); }
      else { void supabase.auth.getUser().then(({ data: account }) => syncSession(account.user)).then(() => queryClient.invalidateQueries()); }
      void router.invalidate();
    });
    return () => data.subscription.unsubscribe();
  }, [queryClient, router, syncSession]);
  return null;
}
