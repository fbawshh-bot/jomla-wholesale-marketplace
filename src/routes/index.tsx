import { createFileRoute, Navigate } from "@tanstack/react-router";
import { z } from "zod";
import { HomePage } from "@/components/home-page";
import { useAuth } from "@/hooks/use-auth";
import type { CatalogFilters } from "@/lib/api";
import { seo } from "@/lib/seo";

const searchSchema = z.object({ q: z.string().optional(), category: z.string().optional(), supplier: z.string().optional(), brand: z.string().optional(), min: z.string().optional(), max: z.string().optional(), sort: z.string().optional(), page: z.number().default(1).catch(1) });
export const Route = createFileRoute("/")({ validateSearch: searchSchema, head: () => seo("سوق الجملة للأعمال", "تسوق منتجات الجملة من موردين معتمدين واكتشف العروض المختارة لمتجرك."), component: Index });
function Index() {
  const search = Route.useSearch(); const navigate = Route.useNavigate(); const { role } = useAuth();
  if (role === "admin") return <Navigate to="/admin" />;
  if (role === "supplier" || role === "family_producer") return <Navigate to="/supplier" />;
  if (role === "delivery") return <Navigate to="/delivery" />;
  const filters: CatalogFilters = { ...search, pageSize: 8 };
  return <HomePage filters={filters} onChange={(patch) => void navigate({ to: ".", search: (previous) => ({ ...previous, ...patch }) })} />;
}
