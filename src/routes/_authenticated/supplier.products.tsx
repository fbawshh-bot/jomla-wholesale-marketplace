import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Edit3, Plus } from "lucide-react";
import { catalogMetaQuery, supplierAccountQuery, supplierProductsQuery } from "@/lib/api";
import { money, productImages, relationName, type Product } from "@/lib/marketplace";
import { useAuth } from "@/hooks/use-auth";
import { seo } from "@/lib/seo";
import { ProductEditor } from "@/components/product-editor";
import { EmptyState, ErrorState, LoadingRows, PageTitle } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/supplier/products")({ head: () => seo("منتجات المورد والمخزون", "إضافة منتجات المورد وتعديل الأسعار والعروض والمخزون."), component: SupplierProductsPage });
function SupplierProductsPage() {
  const { user } = useAuth(); const queryClient = useQueryClient(); const { data: supplier } = useQuery({ ...supplierAccountQuery(user?.id ?? ""), enabled: Boolean(user) }); const { data: products = [], isLoading, isError, refetch } = useQuery({ ...supplierProductsQuery(supplier?.id ?? ""), enabled: Boolean(supplier) }); const { data: meta } = useQuery(catalogMetaQuery());
  const [open,setOpen] = useState(false); const [editing,setEditing] = useState<Product | null>(null);
  const toggle = useMutation({ mutationFn: async (product: Product) => { const { error } = await supabase.from("products").update({ is_active: !product.is_active }).eq("id",product.id); if (error) throw error; }, onSuccess: () => queryClient.invalidateQueries({ queryKey: ["supplier-products"] }) });
  if (!supplier) return <EmptyState title="ملف المورد غير مرتبط بعد" description="تواصل مع الإدارة لربط حسابك بملف المورد." />;
  return <><PageTitle title="المنتجات والمخزون" description="حدّث الأسعار والكميات والعروض؛ تنعكس التغييرات مباشرة على كتالوج التجار." action={<Button onClick={() => { setEditing(null); setOpen(true); }}><Plus />إضافة منتج</Button>} />{isLoading ? <LoadingRows /> : isError ? <ErrorState retry={() => void refetch()} /> : !products.length ? <EmptyState title="لا توجد منتجات" description="أضف أول منتج ليظهر في كتالوج التجار." /> : <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{products.map((product) => <article key={product.id} className="surface-card flex gap-3 p-3"><img src={productImages[product.image_key] ?? productImages["rice"]} alt={product.name} width={1024} height={1024} loading="lazy" className="size-24 shrink-0 rounded-xl object-cover" /><div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-2"><h2 className="text-sm font-bold">{product.name}</h2><Switch checked={product.is_active} onCheckedChange={() => toggle.mutate(product)} aria-label={`تفعيل ${product.name}`} /></div><p className="mt-1 text-[10px] text-muted-foreground">{relationName(product.categories)} · {product.pack_size}</p><div className="mt-2 font-bold text-primary">{money(product.price)}</div><div className="mt-1 text-[10px] text-muted-foreground">المخزون: {product.stock}</div><Button size="xs" variant="outline" className="mt-2" onClick={() => { setEditing(product); setOpen(true); }}><Edit3 />تعديل السعر والمخزون</Button></div></article>)}</div>}<ProductEditor open={open} onOpenChange={setOpen} product={editing} supplierId={supplier.id} suppliers={[supplier]} categories={meta?.categories ?? []} brands={meta?.brands ?? []} /></>;
}
