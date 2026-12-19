import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Filter, PackageSearch, Search, SlidersHorizontal } from "lucide-react";
import { catalogMetaQuery, catalogQuery, type CatalogFilters } from "@/lib/api";
import { EmptyState, ErrorState, LoadingGrid, PageTitle } from "@/components/shared";
import { ProductCard } from "@/components/product-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface Props { filters: CatalogFilters; title: string; description: string; eyebrow?: string; onChange: (filters: Partial<CatalogFilters>) => void }

export function CatalogView({ filters, title, description, eyebrow, onChange }: Props) {
  const { data: meta } = useQuery(catalogMetaQuery());
  const { data, isLoading, isError, refetch } = useQuery(catalogQuery(filters));
  const [local, setLocal] = useState(filters);
  const pages = Math.max(1, Math.ceil((data?.count ?? 0) / (filters.pageSize ?? 8)));
  function submit(event: FormEvent) { event.preventDefault(); onChange({ ...local, page: 1 }); }
  return <>
    <PageTitle eyebrow={eyebrow} title={title} description={description} />
    <form onSubmit={submit} className="surface-card mb-7 p-4 sm:p-5"><div className="mb-4 flex items-center gap-2 text-sm font-bold"><SlidersHorizontal className="size-4 text-primary" />البحث والتصفية المتقدمة</div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><div className="relative sm:col-span-2 lg:col-span-2"><Search className="absolute right-3 top-3.5 size-4 text-muted-foreground" /><Input aria-label="البحث في المنتجات" className="h-11 pr-10" placeholder="ابحث باسم المنتج..." value={local.q ?? ""} onChange={(e) => setLocal({ ...local, q: e.target.value })} /></div>
      <Select value={local.category ?? "all"} onValueChange={(value) => setLocal({ ...local, category: value === "all" ? undefined : value })}><SelectTrigger className="h-11 w-full"><SelectValue placeholder="كل التصنيفات" /></SelectTrigger><SelectContent><SelectItem value="all">كل التصنيفات</SelectItem>{meta?.categories.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent></Select>
      <Select value={local.supplier ?? "all"} onValueChange={(value) => setLocal({ ...local, supplier: value === "all" ? undefined : value })}><SelectTrigger className="h-11 w-full"><SelectValue placeholder="كل الموردين" /></SelectTrigger><SelectContent><SelectItem value="all">كل الموردين</SelectItem>{meta?.suppliers.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent></Select>
      <Select value={local.brand ?? "all"} onValueChange={(value) => setLocal({ ...local, brand: value === "all" ? undefined : value })}><SelectTrigger className="h-11 w-full"><SelectValue placeholder="كل العلامات" /></SelectTrigger><SelectContent><SelectItem value="all">كل العلامات</SelectItem>{meta?.brands.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent></Select>
      <div className="grid grid-cols-2 gap-2"><Input aria-label="أقل سعر" inputMode="numeric" placeholder="أقل سعر" value={local.min ?? ""} onChange={(e) => setLocal({ ...local, min: e.target.value })} /><Input aria-label="أعلى سعر" inputMode="numeric" placeholder="أعلى سعر" value={local.max ?? ""} onChange={(e) => setLocal({ ...local, max: e.target.value })} /></div>
      <Select value={local.sort ?? "newest"} onValueChange={(value) => setLocal({ ...local, sort: value })}><SelectTrigger className="h-11 w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="newest">الأحدث أولاً</SelectItem><SelectItem value="price_asc">السعر: الأقل أولاً</SelectItem><SelectItem value="price_desc">السعر: الأعلى أولاً</SelectItem></SelectContent></Select>
      <Button type="submit" className="h-11 rounded-xl"><Filter />تصفية النتائج</Button></div></form>
    {isLoading ? <LoadingGrid cards={filters.pageSize ?? 8} /> : isError ? <ErrorState retry={() => void refetch()} /> : !data?.items.length ? <EmptyState title="لم نجد منتجات مطابقة" description="جرّب تغيير كلمات البحث أو إزالة بعض عوامل التصفية." action={<Button variant="outline" onClick={() => { setLocal({ pageSize: filters.pageSize }); onChange({ q: undefined, category: undefined, supplier: undefined, brand: undefined, min: undefined, max: undefined, page: 1 }); }}>مسح التصفية</Button>} /> : <>
      <div className="mb-4 flex items-center justify-between text-xs text-muted-foreground"><span><strong className="text-foreground">{data.count}</strong> منتجاً متاحاً</span><span>الصفحة {filters.page ?? 1} من {pages}</span></div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">{data.items.map((product) => <ProductCard key={product.id} product={product} />)}</div>
      {pages > 1 && <nav className="mt-8 flex items-center justify-center gap-1" aria-label="صفحات المنتجات"><Button variant="outline" size="icon" disabled={(filters.page ?? 1) <= 1} onClick={() => onChange({ page: (filters.page ?? 1) - 1 })} aria-label="الصفحة السابقة"><ChevronRight /></Button>{Array.from({ length: pages }).slice(0, 6).map((_, index) => <Button key={index} variant={(filters.page ?? 1) === index + 1 ? "default" : "outline"} size="icon" onClick={() => onChange({ page: index + 1 })}>{index + 1}</Button>)}<Button variant="outline" size="icon" disabled={(filters.page ?? 1) >= pages} onClick={() => onChange({ page: (filters.page ?? 1) + 1 })} aria-label="الصفحة التالية"><ChevronLeft /></Button></nav>}
    </>}
  </>;
}
