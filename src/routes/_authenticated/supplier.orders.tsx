import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, PackageCheck, Send, XCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { supplierAccountQuery, supplierOrdersQuery } from "@/lib/api";
import { formatDate, money, orderStatuses } from "@/lib/marketplace";
import { useAuth } from "@/hooks/use-auth";
import { seo } from "@/lib/seo";
import { EmptyState, ErrorState, LoadingRows, PageTitle, StatusBadge } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/supplier/orders")({
  head: () => seo("الطلبات الواردة", "قبول وتجهيز الطلبات وإرسالها إلى مخزن جملة مارت."),
  component: SupplierOrdersPage,
});

function SupplierOrdersPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: supplier } = useQuery({
    ...supplierAccountQuery(user?.id ?? ""),
    enabled: Boolean(user),
  });

  const { data: orders = [], isLoading, isError, refetch } = useQuery({
    ...supplierOrdersQuery(supplier?.id ?? ""),
    enabled: Boolean(supplier),
  });

  const update = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("sub_orders").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["supplier-orders"] });
      toast.success("تم تحديث الطلب وإشعار العميل");
    },
    onError: (error) => toast.error(error.message),
  });

  const handleCancel = (id: string) => {
    if (window.confirm("هل أنت متأكد من الاعتذار عن هذا الطلب وإلغائه؟")) {
      update.mutate({ id, status: "cancelled" });
    }
  };

  if (!supplier) return <EmptyState title="لم يتم ربط مورد بعد" />;

  return (
    <>
      <PageTitle
        title="الطلبات الواردة"
        description="قبول ثم تجهيز ثم إرسال إلى مخزن جملة مارت. الاستلام والتوزيع والتحصيل بعدها."
      />

      {isLoading ? (
        <LoadingRows />
      ) : isError ? (
        <ErrorState retry={() => void refetch()} />
      ) : !orders.length ? (
        <EmptyState title="لا توجد طلبات واردة" />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <article key={order.id} className="surface-card p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex gap-3">
                  <div className="grid size-11 place-items-center rounded-xl bg-secondary text-primary">
                    <PackageCheck />
                  </div>
                  <div>
                    <h2 className="font-display text-sm font-bold">
                      طلب فرعي #{order.id.slice(0, 8)}
                    </h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatDate(order.created_at, true)} · {money(order.total_amount)}
                    </p>
                  </div>
                </div>
                <StatusBadge status={order.status} />
              </div>

              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {order.order_items?.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between rounded-xl bg-muted p-3 text-xs"
                  >
                    <span>
                      {item.product_name} × {item.quantity}
                    </span>
                    <strong>{money(item.unit_price * item.quantity)}</strong>
                  </div>
                ))}
              </div>

              {/* أزرار إجراءات سريعة ومباشرة للمورد */}
              {["pending", "accepted", "prepared"].includes(order.status) && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {order.status === "pending" && (
                    <Button
                      size="sm"
                      disabled={update.isPending}
                      onClick={() => update.mutate({ id: order.id, status: "accepted" })}
                    >
                      <Check className="size-4" />
                      قبول الطلب
                    </Button>
                  )}
                  {order.status === "accepted" && (
                    <Button
                      size="sm"
                      disabled={update.isPending}
                      onClick={() => update.mutate({ id: order.id, status: "prepared" })}
                    >
                      <PackageCheck className="size-4" />
                      تم التجهيز للتحميل
                    </Button>
                  )}
                  {order.status === "prepared" && (
                    <Button
                      size="sm"
                      disabled={update.isPending}
                      onClick={() => update.mutate({ id: order.id, status: "sent" })}
                    >
                      <Send className="size-4" />
                      إرسال للمخزن
                    </Button>
                  )}
                  {["pending", "accepted"].includes(order.status) && (
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={update.isPending}
                      onClick={() => handleCancel(order.id)}
                    >
                      <XCircle className="size-4" />
                      اعتذار / إلغاء
                    </Button>
                  )}
                </div>
              )}

              <div className="mt-5 max-w-sm">
                <label className="mb-2 block text-xs font-bold">تحديث مرحلة التنفيذ</label>
                <Select
                  value={order.status}
                  onValueChange={(status) => update.mutate({ id: order.id, status })}
                  disabled={
                    update.isPending ||
                    !["pending", "accepted", "prepared", "sent"].includes(order.status)
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {orderStatuses.slice(0, 4).map((status) => (
                      <SelectItem key={status.value} value={status.value}>
                        {status.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
