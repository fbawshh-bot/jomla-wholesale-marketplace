import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowDownLeft, ArrowUpRight, Printer, WalletCards } from "lucide-react";
import { ledgerQuery } from "@/lib/api";
import { formatDate, money } from "@/lib/marketplace";
import { useAuth } from "@/hooks/use-auth";
import { seo } from "@/lib/seo";
import { Logo } from "@/components/brand";
import { EmptyState, ErrorState, LoadingRows, MetricCard, PageTitle } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/statement")({ head: () => seo("كشف الحساب", "كشف حساب المتجر بالمدين والدائن والرصيد المتحرك مع طباعة واضحة."), component: StatementPage });
function StatementPage() {
  const { user, profile } = useAuth(); const { data: entries = [], isLoading, isError, refetch } = useQuery({ ...ledgerQuery(user?.id ?? ""), enabled: Boolean(user) });
  const closing = entries.at(-1)?.balance_after ?? 0; const opening = entries[0] ? entries[0].balance_after + (entries[0].entry_type === "credit" ? entries[0].amount : -entries[0].amount) : 0;
  const debit = entries.filter((item) => item.entry_type === "debit").reduce((sum, item) => sum + item.amount, 0); const credit = entries.filter((item) => item.entry_type === "credit").reduce((sum, item) => sum + item.amount, 0);
  return <><PageTitle title="كشف الحساب" description="سجل مالي تلقائي للتوريدات والتحصيلات والمرتجعات المعتمدة." action={<Button onClick={() => window.print()}><Printer />طباعة كشف الحساب</Button>} />
    <div className="no-print mb-6 grid gap-3 sm:grid-cols-3"><MetricCard label="الرصيد الافتتاحي" value={money(opening)} icon={<WalletCards />} tone="navy" /><MetricCard label="إجمالي المدين" value={money(debit)} hint="قيمة التوريدات" icon={<ArrowUpRight />} tone="offer" /><MetricCard label="الرصيد الختامي" value={money(closing)} hint={`التحصيلات: ${money(credit)}`} icon={<ArrowDownLeft />} /></div>
    <div className="print-area surface-card overflow-hidden"><div className="hidden border-b p-5 print:block"><div className="flex items-center justify-between"><Logo /><div><h2 className="font-display font-bold">كشف حساب عميل</h2><p className="mt-2 text-xs">{profile?.full_name}</p></div></div><div className="mt-4 flex justify-between text-xs"><span>الرصيد الافتتاحي: {money(opening)}</span><strong>الرصيد الختامي: {money(closing)}</strong></div></div><div className="border-b p-5 print:hidden"><h2 className="font-display text-sm font-bold">الحركات المالية</h2><p className="mt-1 text-xs text-muted-foreground">الرصيد المدين يعني مبلغاً مستحقاً على المتجر.</p></div>
      {isLoading ? <div className="p-5"><LoadingRows /></div> : isError ? <ErrorState retry={() => void refetch()} /> : !entries.length ? <EmptyState title="لا توجد حركات مالية" description="تُضاف الحركات تلقائياً عند التسليم والتحصيل واعتماد المرتجعات." /> : <div className="overflow-x-auto"><Table className="min-w-[780px]"><TableHeader><TableRow><TableHead className="text-right">التاريخ</TableHead><TableHead className="text-right">المرجع</TableHead><TableHead className="text-right">البيان</TableHead><TableHead className="text-right">مدين</TableHead><TableHead className="text-right">دائن</TableHead><TableHead className="text-right">الرصيد</TableHead></TableRow></TableHeader><TableBody>{entries.map((entry) => <TableRow key={entry.id}><TableCell>{formatDate(entry.created_at)}</TableCell><TableCell dir="ltr" className="text-right">{entry.reference}</TableCell><TableCell>{entry.description}</TableCell><TableCell className="text-destructive">{entry.entry_type === "debit" ? money(entry.amount) : "—"}</TableCell><TableCell className="text-primary">{entry.entry_type === "credit" ? money(entry.amount) : "—"}</TableCell><TableCell className="font-bold">{money(entry.balance_after)}</TableCell></TableRow>)}</TableBody></Table></div>}
    </div></>;
}
