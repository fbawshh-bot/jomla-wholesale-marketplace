import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { CatalogView } from "@/components/catalog-view";
import { seo } from "@/lib/seo";
const schema = z.object({ q: z.string().optional(), category: z.string().optional(), supplier: z.string().optional(), brand: z.string().optional(), min: z.string().optional(), max: z.string().optional(), sort: z.string().optional(), page: z.number().default(1).catch(1) });
export const Route = createFileRoute("/_authenticated/offers")({ validateSearch: schema, head: () => seo("عروض الجملة", "خصومات وعروض حقيقية على منتجات البقالة والمواد الغذائية بالجملة."), component: OffersPage });
function OffersPage() { const search = Route.useSearch(); const navigate = Route.useNavigate(); return <CatalogView title="العروض والخصومات" eyebrow="وفّر أكثر مع كل طلب" description="منتجات بسعر مخفض لفترة محدودة، مع توضيح السعر قبل وبعد الخصم." filters={{ ...search, offers: true, pageSize: 8 }} onChange={(patch) => void navigate({ to: ".", search: (previous) => ({ ...previous, ...patch }) })} />; }
