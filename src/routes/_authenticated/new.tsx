import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { CatalogView } from "@/components/catalog-view";
import { seo } from "@/lib/seo";
const schema = z.object({ q: z.string().optional(), category: z.string().optional(), supplier: z.string().optional(), brand: z.string().optional(), min: z.string().optional(), max: z.string().optional(), sort: z.string().optional(), page: z.number().default(1).catch(1) });
export const Route = createFileRoute("/_authenticated/new")({ validateSearch: schema, head: () => seo("ما هو جديد", "أحدث منتجات الجملة المضافة من الموردين والمصنعين."), component: NewPage });
function NewPage() { const search = Route.useSearch(); const navigate = Route.useNavigate(); return <CatalogView title="ما هو جديد" eyebrow="وصل حديثاً" description="آخر المنتجات التي أضافها الموردون خلال الأيام الأربعة عشر الماضية." filters={{ ...search, recent: true, pageSize: 8 }} onChange={(patch) => void navigate({ to: ".", search: (previous) => ({ ...previous, ...patch }) })} />; }
