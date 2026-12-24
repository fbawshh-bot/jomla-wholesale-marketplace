import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, MapPin, PackageCheck, Truck, UserRound, XCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { adminOrdersQuery, deliveryAgentsQuery } from "@/lib/api";
import { formatDate, money, orderStatuses, relationName } from "@/lib/marketplace";
import { seo } from "@/lib/seo";
import { EmptyState, ErrorState, LoadingRows, PageTitle, StatusBadge } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/admin/orders")({
  head: () => seo("الطلبات والتوزيع", "إدارة جميع الطلبات وإسناد الشحنات للموزعين في جملة مارت."),
  component: OrdersAdminPage,
});

function OrdersAdminPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data: orders = [], isLoading, isError, refetch } = useQuery(adminOrdersQuery());
  const { data: agents = [] } = useQuery(deliveryAgentsQuery());

  const update = useMutation({
    mutationFn: async ({ id, status, agent }: { id: string; status?: string; agent?: string }) => {
      const payload = {
        ...(status ? { status } : {}),
        ...(agent !== undefined
          ? {
              delivery_agent_id: agent || null,
              ...(agent ? { status: "out_for_delivery" } : {}),
            }
          : {}),
      };
      const { error } = await supabase.from("sub_orders").update(payload).eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["orders"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-metrics"] }),
      ]);
      toast.success("تم تحديث الطلب الفرعي");
    },
    onError: (error) => toast.error(error.message),
  });

  // حساب عدد الطلبات الفرعية لكل حالة للفلترة السريعة
  const allSubOrders = orders.flatMap((o) => o.sub_orders ?? []);
  const statusCounts = orderStatuses.reduce<Record<string, number>>((acc, item) => {
    acc[item.value] = allSubOrders.filter((s) => s.status === item.value).length;
    return acc;
  }, {});

  // تصفية الطلبات المعروضة بناءً على الحالة المختارة
  const filteredOrders =
    statusFilter === "all"
      ? orders
      : orders.filter((order) => order.sub_orders?.some((sub) => sub.status === statusFilter));

  const handleCancel = (subId: string) => {
    if (window.confirm("هل أنت متأكد من إلغاء هذا الطلب الفرعي؟")) {
      update.mutate({ id: subId, status: "cancelled" });
    }
  };

  return (
    <>
      <PageTitle
        title="الطلبات والتوزيع"
        description="إدارة الشحنات المستلمة للموزعين وتابع كل مورد بشكل مستقل."
      />

      {/* أزرار الفلترة السريعة حسب الحالة */}
      {!isLoading && !isError && orders.length > 0 && (
        <div className="mb-5 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={statusFilter === "all" ? "default" : "outline"}
            onClick={() => setStatusFilter("all")}
          >
            الكل ({allSubOrders.length})
          </Button>
          {orderStatuses.map((item) => (
            <Button
              key={item.value}
              size="sm"
              variant={statusFilter === item.value ? "default" : "outline"}
              onClick={() => setStatusFilter(item.value)}
            >
              {item.label} ({statusCounts[item.value] ?? 0})
            </Button>
          ))}
        </div>
      )}

      {isLoading ? (
        <LoadingRows />
      ) : isError ? (
        <ErrorState retry={() => void refetch()} />
      ) : !filteredOrders.length ? (
        <EmptyState title="لا توجد طلبات مطابقة" />
      ) : (
        <div className="space-y-5">
          {filteredOrders.map((order) => {
            const visibleSubOrders =
              statusFilter === "all"
                ? order.sub_orders ?? []
                : (order.sub_orders ?? []).filter((sub) => sub.status === statusFilter);

            return (
              <article key={order.id} className="surface-card overflow-hidden">
                <header className="flex flex-col gap-3 border-b bg-muted/30 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-display text-sm font-bold" dir="ltr">
                      {order.order_number}
                    </h2>
                    <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <UserRound className="size-3" />
                        {order.profiles?.full_name}
                      </span>
                      <span>{formatDate(order.created_at, true)}</span>
                    </div>
                  </div>
                  <div className="font-display text-lg font-bold text-primary">
                    {money(order.total_amount)}
                  </div>
                </header>

                <div className="flex items-start gap-2 border-b px-5 py-3 text-xs text-muted-foreground">
                  <MapPin className="mt-0.5 size-4 shrink-0" />
                  <span>
                    {order.shipping_addresses?.branch_name} -{" "}
                    {order.shipping_addresses?.governorate}،{" "}
                    {order.shipping_addresses?.city} -{" "}
                    {order.shipping_addresses?.detailed_address}
                  </span>
                </div>

                <div className="space-y-4 p-4 sm:p-5">
                  {visibleSubOrders.map((sub) => (
                    <section key={sub.id} className="rounded-2xl border p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-bold">{relationName(sub.suppliers)}</h3>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {sub.order_items?.length ?? 0} أصناف · {money(sub.total_amount)}
                          </p>
                        </div>
                        <StatusBadge status={sub.status} />
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        {sub.order_items?.map((item) => (
                          <span key={item.id} className="rounded-lg bg-muted px-2 py-1 text-[10px]">
                            {item.product_name} × {item.quantity}
                          </span>
                        ))}
                      </div>

                      {/* أزرار إجراءات سريعة لدورة حياة الطلب */}
                      {!["delivered", "cancelled"].includes(sub.status) && (
                        <div className="mt-4 flex flex-wrap gap-2">
                          {sub.status === "pending" && (
                            <Button
                              size="sm"
                              disabled={update.isPending}
                              onClick={() => update.mutate({ id: sub.id, status: "accepted" })}
                            >
                              <Check className="size-4" />
                              قبول الطلب
                            </Button>
                          )}
                          {sub.status === "accepted" && (
                            <Button
                              size="sm"
                              disabled={update.isPending}
                              onClick={() => update.mutate({ id: sub.id, status: "prepared" })}
                            >
                              <PackageCheck className="size-4" />
                              تم التجهيز
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={update.isPending}
                            onClick={() => handleCancel(sub.id)}
                          >
                            <XCircle className="size-4" />
                            إلغاء الطلب
                          </Button>
                        </div>
                      )}

                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-2 block text-[11px] font-bold">
                            حالة الطلب الفرعي
                          </label>
                          <Select
                            value={sub.status}
                            onValueChange={(value) => update.mutate({ id: sub.id, status: value })}
                            disabled={update.isPending}
                          >
                            <SelectTrigger className="w-full">
                              <PackageCheck />
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {orderStatuses.map((item) => (
                                <SelectItem key={item.value} value={item.value}>
                                  {item.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <label className="mb-2 block text-[11px] font-bold">
                            إسناد للموزع
                          </label>
                          <Select
                            value={sub.delivery_agent_id ?? "none"}
                            onValueChange={(value) =>
                              update.mutate({
                                id: sub.id,
                                agent: value === "none" ? "" : value,
                              })
                            }
                            disabled={
                              update.isPending || ["delivered", "cancelled"].includes(sub.status)
                            }
                          >
                            <SelectTrigger className="w-full">
                              <Truck />
                              <SelectValue placeholder="اختر الموزع" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">بدون موزع</SelectItem>
                              {agents.map((agent) => (
                                <SelectItem key={agent.id} value={agent.id}>
                                  {agent.full_name} - {agent.phone}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </section>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
