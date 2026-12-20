import { createFileRoute, Navigate } from "@tanstack/react-router";
import { z } from "zod";
import { HomePage } from "@/components/home-page";
import { useAuth } from "@/hooks/use-auth";
import { seo } from "@/lib/seo";
const searchSchema = z.object({ q: z.string().optional(), category: z.string().optional(), supplier: z.string().optional(), brand: z.string().optional(), min: z.string().optional(), max: z.string().optional(), sort: z.string().optional(), page: z.number().default(1).catch(1) });
export const Route = createFileRoute("/_authenticated/dashboard")({ validateSearch: searchSchema, head: () => seo("لوحة العميل", "تسوق منتجات الجملة واكتشف العروض المختارة لمتجرك."), component: DashboardPage });
function DashboardPage() { const search = Route.useSearch(); const navigate = Route.useNavigate(); const { role } = useAuth(); if (role === "admin") return <Navigate to="/admin" />; if (role === "supplier" || role === "family_producer") return <Navigate to="/supplier" />; if (role === "delivery") return <Navigate to="/delivery" />; return <HomePage filters={{ ...search, pageSize: 8 }} onChange={(patch) => void navigate({ to: ".", search: (previous) => ({ ...previous, ...patch }) })} />; }
