import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Boxes, CircleDollarSign, Clock3, PackageCheck } from "lucide-react";
import { supplierAccountQuery, supplierOrdersQuery, supplierProductsQuery } from "@/lib/api";
import { money, relationName } from "@/lib/marketplace";
import { useAuth } from "@/hooks/use-auth";
import { seo } from "@/lib/seo";
import { EmptyState, ErrorState, LoadingRows, MetricCard, PageTitle, StatusBadge } from "@/components/shared";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/supplier/")({ head: () => seo("بوابة المورد", "نظرة المورد على المنتجات والمبيعات والطلبات الواردة وحالة التنفيذ."), component: SupplierPage });
function SupplierPage() {
  const { user } = useAuth(); const { data: supplier, isLoading, isError, refetch } = useQuery({ ...supplierAccountQuery(user?.id ?? ""), enabled: Boolean(user) });
  const { data: products = [] } = useQuery({ ...supplierProductsQuery(supplier?.id ?? ""), enabled: Boolean(supplier) }); const { data: orders = [] } = useQuery({ ...supplierOrdersQuery(supplier?.id ?? ""), enabled: Boolean(supplier) });
  if (isLoading) return <LoadingRows />; if (isError) return <ErrorState retry={() => void refetch()} />;
  if (!supplier) return <EmptyState title="ملف المورد غير مرتبط بعد" description="حسابك معتمد. تحتاج الإدارة فقط إلى ربطه بملف المورد لتتمكن من إدارة المنتجات والطلبات." />;
  const sales = orders.filter((item) => item.status === "delivered").reduce((sum,item) => sum + item.total_amount,0); const active = orders.filter((item) => !["delivered","cancelled"].includes(item.status));
  return <><PageTitle title={supplier.name} eyebrow="بوابة المورد" description={supplier.description} action={<Button asChild><Link to="/supplier/products">إدارة المنتجات<ArrowLeft /></Link></Button>} /><div className="grid gap-3 sm:grid-cols-3"><MetricCard label="المنتجات" value={String(products.length)} hint={`${products.reduce((sum,item) => sum + item.stock,0)} وحدة بالمخزون`} icon={<Boxes />} /><MetricCard label="طلبات قيد التنفيذ" value={String(active.length)} hint="تحتاج قبولاً أو تجهيزاً أو إرسالاً" icon={<Clock3 />} tone="offer" /><MetricCard label="المبيعات المسلمة" value={money(sales)} hint="إجمالي الطلبات المكتملة" icon={<CircleDollarSign />} tone="navy" /></div><section className="mt-7"><div className="mb-4 flex items-center justify-between"><h2 className="font-display text-base font-bold">أحدث الطلبات الواردة</h2><Link to="/supplier/orders" className="text-xs font-bold text-primary">عرض الكل</Link></div>{!orders.length ? <EmptyState title="لا توجد طلبات واردة" description="ستظهر هنا الطلبات عند شراء التجار لمنتجاتك." /> : <div className="surface-card divide-y">{orders.slice(0,5).map((order) => <div key={order.id} className="flex items-center gap-3 p-4"><div className="grid size-10 place-items-center rounded-xl bg-secondary text-primary"><PackageCheck /></div><div className="min-w-0 flex-1"><div className="text-sm font-bold">طلب فرعي #{order.id.slice(0,8)}</div><div className="mt-1 text-xs text-muted-foreground">{order.order_items?.length} أصناف · {money(order.total_amount)}</div></div><StatusBadge status={order.status} /></div>)}</div>}</section></>;
}
