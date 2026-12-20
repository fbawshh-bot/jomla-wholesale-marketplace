import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { CatalogView } from "@/components/catalog-view";
import { seo } from "@/lib/seo";
const schema = z.object({ q: z.string().optional(), category: z.string().optional(), supplier: z.string().optional(), brand: z.string().optional(), min: z.string().optional(), max: z.string().optional(), sort: z.string().optional(), page: z.number().default(1).catch(1) });
export const Route = createFileRoute("/_authenticated/products")({ validateSearch: schema, head: () => seo("المنتجات والموردون", "كتالوج الجملة الكامل مع البحث والتصفية حسب التصنيف والمورد والعلامة والسعر."), component: ProductsPage });
function ProductsPage() { const search = Route.useSearch(); const navigate = Route.useNavigate(); return <CatalogView title="المنتجات والموردون" eyebrow="كتالوج الجملة" description="كل ما يحتاجه متجرك من موردين معتمدين، بأسعار وكميات واضحة." filters={{ ...search, pageSize: 8 }} onChange={(patch) => void navigate({ to: ".", search: (previous) => ({ ...previous, ...patch }) })} />; }
