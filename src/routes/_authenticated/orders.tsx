import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, ChevronDown, Eye, PackageCheck, Printer, RotateCcw, Search } from "lucide-react";
import { retailerOrdersQuery } from "@/lib/api";
import { formatDate, money, orderStatuses, relationName, type Order } from "@/lib/marketplace";
import { useAuth } from "@/hooks/use-auth";
import { seo } from "@/lib/seo";
import { OrderDocument } from "@/components/order-document";
import { OrderStepper } from "@/components/order-stepper";
import { EmptyState, ErrorState, LoadingRows, PageTitle, StatusBadge } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/orders")({
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search["q"] === "string" ? search["q"] : undefined,
    status: typeof search["status"] === "string" ? search["status"] : undefined,
    from: typeof search["from"] === "string" ? search["from"] : undefined,
    to: typeof search["to"] === "string" ? search["to"] : undefined,
  }),
  head: () =>
    seo(
      "متابعة الطلبات",
      "تتبع كل طلب وحالة كل مورد بشكل مستقل من القبول حتى التسليم."
    ),
  component: OrdersPage,
});

function OrdersPage() {
  const { user } = useAuth();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [selected, setSelected] = useState<Order | null>(null);

  const { data: orders = [], isLoading, isError, refetch } = useQuery({
    ...retailerOrdersQuery(user?.id ?? ""),
    enabled: Boolean(user),
  });

  const filtered = orders.filter(
    (order) =>
      (!search.q || order.order_number.includes(search.q)) &&
      (!search.from || order.created_at >= search.from) &&
      (!search.to || order.created_at <= `${search.to}T23:59:59`) &&
      (!search.status ||
        search.status === "all" ||
        order.sub_orders?.some((item) => item.status === search.status))
  );

  return (
    <>
      <PageTitle
        title="متابعة الطلبات"
        description="لكل مورد مسار تجهيز وتسليم مستقل داخل الطلب نفسه."
      />

      <div className="surface-card mb-6 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="absolute right-3 top-3 size-4 text-muted-foreground" />
          <Input
            aria-label="البحث برقم الطلب"
            className="pr-10"
            placeholder="رقم الطلب..."
            value={search.q ?? ""}
            onChange={(e) =>
              void navigate({
                to: ".",
                search: (previous) => ({ ...previous, q: e.target.value || undefined }),
              })
            }
          />
        </div>
        <Input
          aria-label="من تاريخ"
          type="date"
          value={search.from ?? ""}
          onChange={(e) =>
            void navigate({
              to: ".",
              search: (previous) => ({ ...previous, from: e.target.value || undefined }),
            })
          }
        />
        <Input
          aria-label="إلى تاريخ"
          type="date"
          value={search.to ?? ""}
          onChange={(e) =>
            void navigate({
              to: ".",
              search: (previous) => ({ ...previous, to: e.target.value || undefined }),
            })
          }
        />
        <Select
          value={search.status ?? "all"}
          onValueChange={(value) =>
            void navigate({
              to: ".",
              search: (previous) => ({
                ...previous,
                status: value === "all" ? undefined : value,
              }),
            })
          }
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="كل الحالات" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">كل الحالات</SelectItem>
            {orderStatuses.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <LoadingRows />
      ) : isError ? (
        <ErrorState retry={() => void refetch()} />
      ) : !filtered.length ? (
        <EmptyState
          title="لا توجد طلبات مطابقة"
          description="ابدأ التسوق أو غيّر عوامل البحث لعرض طلباتك."
        />
      ) : (
        <div className="space-y-5">
          {filtered.map((order) => (
            <article key={order.id} className="surface-card overflow-hidden">
              <header className="flex flex-col gap-4 border-b bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <div>
                  <div className="flex items-center gap-2">
                    <PackageCheck className="size-4 text-primary" />
                    <h2 className="font-display text-sm font-bold" dir="ltr">
                      {order.order_number}
                    </h2>
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-[11px] text-muted-foreground">
                    <CalendarDays className="size-3" />
                    {formatDate(order.created_at, true)}
                    <span>·</span>
                    {order.payment_method === "cash" ? "نقدي" : "آجل"}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="font-display text-lg font-bold text-primary">
                    {money(order.total_amount)}
                  </div>
                  <Button variant="outline" size="sm" onClick={() => setSelected(order)}>
                    <Eye />
                    التفاصيل
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => window.print()}>
                    <Printer />
                    طباعة
                  </Button>
                </div>
              </header>

              <div className="space-y-5 p-4 sm:p-5">
                {order.sub_orders?.map((subOrder) => (
                  <section key={subOrder.id} className="rounded-2xl border p-4">
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-bold">{relationName(subOrder.suppliers)}</h3>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {subOrder.order_items?.length ?? 0} أصناف · {money(subOrder.total_amount)}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={subOrder.status} />
                        {subOrder.status === "delivered" && (
                          <Button variant="outline" size="sm" asChild>
                            <Link to="/returns">
                              <RotateCcw className="size-3.5" />
                              طلب مرتجع
                            </Link>
                          </Button>
                        )}
                      </div>
                    </div>

                    <OrderStepper status={subOrder.status} />

                    <details className="mt-3 text-xs">
                      <summary className="flex cursor-pointer items-center gap-1 text-muted-foreground">
                        عرض الأصناف
                        <ChevronDown className="size-3" />
                      </summary>
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        {subOrder.order_items?.map((item) => (
                          <div
                            key={item.id}
                            className="flex justify-between rounded-lg bg-muted p-3"
                          >
                            <span>
                              {item.product_name} × {item.quantity}
                            </span>
                            <strong>{money(item.unit_price * item.quantity)}</strong>
                          </div>
                        ))}
                      </div>
                    </details>
                  </section>
                ))}
              </div>

              <div className="print-area hidden print:block">
                <OrderDocument order={order} />
              </div>
            </article>
          ))}
        </div>
      )}

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl" dir="rtl">
          <DialogHeader>
            <DialogTitle>تفاصيل الطلب</DialogTitle>
            <DialogDescription>
              الأصناف والقيم ومسارات الموردين.
            </DialogDescription>
          </DialogHeader>
          {selected && <OrderDocument order={selected} />}
          <Button onClick={() => window.print()}>
            <Printer />
            طباعة تفاصيل الطلب
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
