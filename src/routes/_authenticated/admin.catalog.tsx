import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Boxes, Check, Edit3, Plus, Tag, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { adminProductsQuery, adminSuppliersQuery, adminTaxonomyQuery } from "@/lib/api";
import { money, productImages, relationName, type Product } from "@/lib/marketplace";
import { seo } from "@/lib/seo";
import { EmptyState, ErrorState, LoadingRows, PageTitle, SubmitButton } from "@/components/shared";
import { ProductEditor } from "@/components/product-editor";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/_authenticated/admin/catalog")({
  validateSearch: (search: Record<string, unknown>) => ({ tab: typeof search["tab"] === "string" ? search["tab"] : undefined }),
  head: () => seo("الكتالوج والتصنيفات", "إدارة المنتجات والأسعار والمخزون والتصنيفات والعلامات التجارية."),
  component: CatalogAdminPage,
});

function CatalogAdminPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const tab = search.tab ?? "products";
  const { data: products = [], isLoading, isError, refetch } = useQuery(adminProductsQuery());
  const { data: taxonomy } = useQuery(adminTaxonomyQuery());
  const { data: suppliers = [] } = useQuery(adminSuppliersQuery());
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [name, setName] = useState("");

  const remove = useMutation({
    mutationFn: async ({ table, id }: { table: "products" | "categories" | "brands"; id: string }) => {
      const { error } = await supabase.from(table).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: async (_data, vars) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: [vars.table === "products" ? "admin-products" : "admin-taxonomy"] }),
        queryClient.invalidateQueries({ queryKey: ["catalog-meta"] }),
      ]);
      toast.success("تم حذف السجل");
    },
    onError: () => toast.error("لا يمكن حذف سجل مرتبط ببيانات أخرى"),
  });

  const reviewPrice = useMutation({
    mutationFn: async ({ product, approve }: { product: any; approve: boolean }) => {
      const payload = approve
        ? {
            price: product.pending_price,
            pending_price: null,
            price_status: "approved",
            price_updated_at: new Date().toISOString(),
          }
        : {
            pending_price: null,
            price_status: "rejected",
          };
      const { error } = await supabase.from("products").update(payload as any).eq("id", product.id);
      if (error) throw error;
      return approve;
    },
    onSuccess: async (approve) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-products"] }),
        queryClient.invalidateQueries({ queryKey: ["catalog"] }),
        queryClient.invalidateQueries({ queryKey: ["supplier-products"] }),
      ]);
      toast.success(approve ? "تم اعتماد السعر الجديد وتحديث الكتالوج" : "تم رفض السعر الجديد وبقاء السعر الحالي");
    },
    onError: (error: any) => toast.error(error?.message || "تعذر تنفيذ المراجعة"),
  });

  const toggle = useMutation({
    mutationFn: async ({ table, id, value }: { table: "categories" | "brands"; id: string; value: boolean }) => {
      const { error } = await supabase.from(table).update({ is_active: value }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-taxonomy"] });
      void queryClient.invalidateQueries({ queryKey: ["catalog-meta"] });
    },
  });

  const addTaxonomy = useMutation({
    mutationFn: async (event: FormEvent) => {
      event.preventDefault();
      if (!name.trim() || (tab !== "categories" && tab !== "brands")) return;
      const { error } = await supabase.from(tab).insert({ name: name.trim() });
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-taxonomy"] });
      setName("");
      toast.success("تمت الإضافة");
    },
    onError: () => toast.error("الاسم موجود أو تعذر الحفظ"),
  });

  const categories = taxonomy?.categories ?? [];
  const brands = taxonomy?.brands ?? [];

  return (
    <>
      <PageTitle
        title="الكتالوج والتصنيفات"
        description="إدارة موحدة للمنتجات والمخزون والأسعار والتصنيفات والعلامات."
        action={tab === "products" ? <Button onClick={() => { setEditing(null); setEditorOpen(true); }}><Plus />إضافة منتج</Button> : undefined}
      />
      <Tabs value={tab} onValueChange={(value) => void navigate({ to: ".", search: { tab: value } })}>
        <TabsList className="mb-6 grid w-full grid-cols-3">
          <TabsTrigger value="products">المنتجات</TabsTrigger>
          <TabsTrigger value="categories">التصنيفات</TabsTrigger>
          <TabsTrigger value="brands">العلامات</TabsTrigger>
        </TabsList>
        <TabsContent value="products">
          {isLoading ? (
            <LoadingRows />
          ) : isError ? (
            <ErrorState retry={() => void refetch()} />
          ) : !products.length ? (
            <EmptyState />
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {products.map((product: any) => {
                const hasPendingPrice = product.price_status === "pending" && product.pending_price !== null && product.pending_price !== undefined;
                return (
                  <article key={product.id} className="surface-card flex flex-col gap-3 p-3">
                    <div className="flex gap-3">
                      <img src={productImages[product.image_key] ?? productImages["rice"]} alt="" width={1024} height={1024} loading="lazy" className="size-20 shrink-0 rounded-xl object-cover" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h2 className="truncate text-sm font-bold">{product.name}</h2>
                          <span className={`size-2 shrink-0 rounded-full ${product.is_active ? "bg-primary" : "bg-muted-foreground"}`} />
                        </div>
                        <p className="mt-1 truncate text-[10px] text-muted-foreground">{relationName(product.suppliers)}</p>
                        <div className="mt-2 text-sm font-bold text-primary">{money(product.price)}</div>
                        <div className="mt-1 text-[10px] text-muted-foreground">المخزون: {product.stock} · {product.pack_size}</div>
                        <div className="mt-2 flex gap-1">
                          <Button size="xs" variant="outline" onClick={() => { setEditing(product); setEditorOpen(true); }}><Edit3 />تعديل</Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button size="icon-xs" variant="ghost" className="text-destructive" aria-label={`حذف ${product.name}`}><Trash2 /></Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>حذف {product.name}؟</AlertDialogTitle>
                                <AlertDialogDescription>ستبقى بيانات المنتج في الطلبات السابقة، لكنه سيختفي من الكتالوج.</AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>إلغاء</AlertDialogCancel>
                                <AlertDialogAction onClick={() => remove.mutate({ table: "products", id: product.id })}>حذف</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    </div>
                    {hasPendingPrice && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-xs">
                        <span className="font-bold text-amber-800">سعر قيد المراجعة: {money(product.pending_price)}</span>
                        <div className="flex gap-1.5">
                          <Button size="xs" disabled={reviewPrice.isPending} onClick={() => reviewPrice.mutate({ product, approve: true })}>
                            <Check className="size-3.5" />اعتماد
                          </Button>
                          <Button size="xs" variant="outline" disabled={reviewPrice.isPending} onClick={() => reviewPrice.mutate({ product, approve: false })}>
                            <X className="size-3.5" />رفض
                          </Button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </TabsContent>
        {(["categories", "brands"] as const).map((section) => (
          <TabsContent key={section} value={section}>
            <form onSubmit={(event) => addTaxonomy.mutate(event)} className="surface-card mb-5 flex gap-2 p-4">
              <Input aria-label={section === "categories" ? "اسم التصنيف الجديد" : "اسم العلامة الجديدة"} placeholder={section === "categories" ? "اسم التصنيف الجديد" : "اسم العلامة الجديدة"} value={name} onChange={(e) => setName(e.target.value)} />
              <SubmitButton loading={addTaxonomy.isPending} type="submit"><Plus />إضافة</SubmitButton>
            </form>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(section === "categories" ? categories : brands).map((item) => (
                <div key={item.id} className="surface-card flex items-center gap-3 p-4">
                  <div className="grid size-10 place-items-center rounded-xl bg-secondary text-primary">
                    {section === "categories" ? <Boxes /> : <Tag />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold">{item.name}</div>
                    <div className="mt-1 text-[10px] text-muted-foreground">{item.is_active ? "نشط" : "متوقف"}</div>
                  </div>
                  <Switch checked={item.is_active} onCheckedChange={(value) => toggle.mutate({ table: section, id: item.id, value })} aria-label={`تفعيل ${item.name}`} />
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="icon-sm" className="text-destructive" aria-label={`حذف ${item.name}`}><Trash2 /></Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>حذف {item.name}؟</AlertDialogTitle>
                        <AlertDialogDescription>لا يمكن الحذف إذا كانت هناك منتجات مرتبطة به.</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>إلغاء</AlertDialogCancel>
                        <AlertDialogAction onClick={() => remove.mutate({ table: section, id: item.id })}>حذف</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              ))}
            </div>
          </TabsContent>
        ))}
      </Tabs>
      <ProductEditor open={editorOpen} onOpenChange={setEditorOpen} product={editing} suppliers={suppliers} categories={categories.filter((item) => item.is_active)} brands={brands.filter((item) => item.is_active)} />
    </>
  );
}
