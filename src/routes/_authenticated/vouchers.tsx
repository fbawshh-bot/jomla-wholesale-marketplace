import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Printer, ReceiptText, Search } from "lucide-react";
import { vouchersQuery } from "@/lib/api";
import { formatDate, money } from "@/lib/marketplace";
import { useAuth } from "@/hooks/use-auth";
import { seo } from "@/lib/seo";
import { Logo } from "@/components/brand";
import { EmptyState, ErrorState, LoadingRows, PageTitle } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/vouchers")({ validateSearch: (search: Record<string, unknown>) => ({ q: typeof search["q"] === "string" ? search["q"] : undefined }), head: () => seo("سندات القبض", "سندات التحصيل النقدي والمرتجعات المعتمدة مع نموذج قابل للطباعة."), component: VouchersPage });
function VouchersPage() {
  const { user, profile } = useAuth(); const search = Route.useSearch(); const navigate = Route.useNavigate();
  const { data: vouchers = [], isLoading, isError, refetch } = useQuery({ ...vouchersQuery(user?.id), enabled: Boolean(user) });
  const filtered = vouchers.filter((item) => !search.q || item.voucher_number.includes(search.q) || item.notes.includes(search.q));
  return <><PageTitle title="سندات القبض" description="مستندات مالية تصدر تلقائياً عند التحصيل أو اعتماد مرتجع." /><div className="no-print relative mb-6 max-w-md"><Search className="absolute right-3 top-3 size-4 text-muted-foreground" /><Input aria-label="البحث في السندات" className="pr-10" placeholder="رقم السند أو البيان..." value={search.q ?? ""} onChange={(e) => void navigate({ to: ".", search: { q: e.target.value || undefined } })} /></div>
    {isLoading ? <LoadingRows /> : isError ? <ErrorState retry={() => void refetch()} /> : !filtered.length ? <EmptyState title="لا توجد سندات قبض" description="ستظهر هنا سندات التحصيل والمرتجعات فور إصدارها." /> : <div className="grid items-start gap-5 md:grid-cols-2 xl:grid-cols-3">{filtered.map((voucher) => <article key={voucher.id} className="surface-card overflow-hidden"><div className="no-print flex items-start justify-between p-5"><div className="flex gap-3"><div className="grid size-11 place-items-center rounded-xl bg-success text-success-foreground"><ReceiptText /></div><div><h2 className="font-display text-sm font-bold" dir="ltr">{voucher.voucher_number}</h2><p className="mt-2 text-xs text-muted-foreground">{formatDate(voucher.created_at, true)}</p></div></div><Button variant="outline" size="icon-sm" aria-label={`طباعة ${voucher.voucher_number}`} onClick={() => window.print()}><Printer /></Button></div><div className="no-print border-t bg-muted/30 p-5"><div className="font-display text-xl font-bold text-primary">{money(voucher.amount)}</div><p className="mt-2 text-xs leading-6 text-muted-foreground">{voucher.notes}</p><div className="mt-3 text-[10px]">{voucher.method === "credit" ? "قيد مرتجع" : "تحصيل نقدي"}</div></div><div className="print-area hidden p-5 print:block"><div className="flex justify-between border-b pb-5"><Logo /><div><h2 className="font-display text-lg font-bold">سند قبض</h2><p className="mt-2 text-xs">{voucher.voucher_number}</p></div></div><div className="my-6 grid grid-cols-2 gap-5 text-xs"><div>التاريخ<div className="mt-2 font-bold">{formatDate(voucher.created_at)}</div></div><div>المبلغ<div className="mt-2 font-bold text-primary">{money(voucher.amount)}</div></div><div>استلمنا من<div className="mt-2 font-bold">{profile?.full_name}</div></div><div>طريقة السداد<div className="mt-2 font-bold">{voucher.method === "credit" ? "قيد مرتجع" : "نقداً"}</div></div></div><div className="rounded-xl bg-muted p-4 text-xs leading-6">وذلك مقابل: {voucher.notes}</div><div className="mt-10 flex justify-between text-xs"><span>توقيع المحصل: ................</span><span>توقيع العميل: ................</span></div></div></article>)}</div>}
  </>;
}
