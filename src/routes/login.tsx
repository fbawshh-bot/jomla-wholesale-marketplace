import { createFileRoute } from "@tanstack/react-router";
import { AuthPortal } from "@/components/auth-portal";
import { seo } from "@/lib/seo";
export const Route = createFileRoute("/login")({ validateSearch: (search: Record<string, unknown>) => ({ mode: typeof search["mode"] === "string" ? search["mode"] : undefined, type: typeof search["type"] === "string" ? search["type"] : undefined }), head: () => seo("بوابة الدخول الموحدة", "تسجيل الدخول برقم الهاتف أو إنشاء حساب عميل أو مورد أو أسرة منتجة أو مندوب توزيع."), component: LoginPage });
function LoginPage() { const search = Route.useSearch(); return <AuthPortal initialMode={search.mode === "register" ? "register" : "login"} initialType={search.type} />; }
