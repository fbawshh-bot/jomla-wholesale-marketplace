import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Banknote, CheckCircle2, MapPin, Navigation, PackageCheck, Phone, Truck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { deliveryOrdersQuery } from "@/lib/api";
import { formatDate, money, relationName, type SubOrder } from "@/lib/marketplace";
import { useAuth } from "@/hooks/use-auth";
import { seo } from "@/lib/seo";
import { EmptyState, ErrorState, LoadingRows, MetricCard, PageTitle, StatusBadge, SubmitButton } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/delivery")({
  head: () => seo("مهام التوصيل", "الطلبات المسندة للموزع مع العنوان وتأكيد التسليم وتسجيل النقد المحصل."),
  component: DeliveryPage,
});

function DeliveryPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: assignments = [], isLoading, isError, refetch } = useQuery({
    ...deliveryOrdersQuery(user?.id ?? ""),
    enabled: Boolean(user),
  });

  const [selected, setSelected] = useState<SubOrder | null>(null);
  const [cash, setCash] = useState("0");
  const [reportTarget, setReportTarget] = useState<SubOrder | null>(null);
  const [reason, setReason] = useState("");

  const deliver = useMutation({
    mutationFn: async () => {
      if (!selected) return;
      const amount = Number(cash);
      if (amount < 0 || amount > selected.total_amount) {
        throw new Error("مبلغ التحصيل يجب أن يكون بين صفر وقيمة الطلب");
      }
      const { error } = await supabase
        .from("sub_orders")
        .update({
          status: "delivered",
          cash_collected: amount,
          delivered_at: new Date().toISOString(),
        })
        .eq("id", selected.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["orders"] }),
        queryClient.invalidateQueries({ queryKey: ["ledger"] }),
        queryClient.invalidateQueries({ queryKey: ["vouchers"] }),
      ]);
      setSelected(null);
      toast.success("تم التسليم وترحيل الحساب وإصدار السند تلقائياً");
    },
    onError: (error) => toast.error(error.message),
  });

  const reportIssue = useMutation({
    mutationFn: async () => {
      if (!reportTarget) return;
      const trimmed = reason.trim();
      if (!trimmed) {
        throw new Error("يرجى كتابة سبب تعذّر التسليم");
      }
      const orderNum = reportTarget.orders?.order_number ?? reportTarget.id.slice(0, 8);
      const { error } = await supabase.from("notifications").insert({
        user_id: reportTarget.orders?.retailer_id ?? user?.id,
        title: `تعذّر تسليم الطلب ${orderNum}`,
        message: `أبلغ الموزع بتعذّر التسليم. السبب: ${trimmed}`,
        type: "warning",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setReportTarget(null);
      setReason("");
      toast.success("تم إرسال بلاغ تعذّر التسليم بنجاح");
    },
    onError: (error) => toast.error(error.message),
  });

  const active = assignments.filter((item) => item.status === "out_for_delivery");
  const delivered = assignments.filter((item) => item.status === "delivered");

  return (
    <>
      <PageTitle
        title="مهام التوصيل"
        description="طلباتك المسندة مع عنوان كل عميل وتأكيد التسليم والتحصيل."
      />

      <div className="mb-6 grid grid-cols-2 gap-3">
        <MetricCard label="قيد التوصيل" value={String(active.length)} icon={<Truck />} />
        <MetricCard label="تم تسليمها" value={String(delivered.length)} icon={<PackageCheck />} tone="navy" />
      </div>

      {isLoading ? (
        <LoadingRows />
      ) : isError ? (
        <ErrorState retry={() => void refetch()} />
      ) : !assignments.length ? (
        <EmptyState
          title="لا توجد مهام مسندة"
          description="ستظهر هنا الشحنات عند إسنادها إليك من إدارة جملة مارت."
        />
      ) : (
        <div className="space-y-4">
          {assignments.map((assignment) => (
            <article key={assignment.id} className="surface-card overflow-hidden">
              <div className="flex items-center justify-between border-b bg-muted/30 p-4">
                <div>
                  <div className="font-display text-sm font-bold" dir="ltr">
                    {assignment.orders?.order_number}
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {relationName(assignment.suppliers)}
                  </div>
                </div>
                <StatusBadge status={assignment.status} />
              </div>

              <div className="p-4 sm:p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="font-bold">{assignment.orders?.profiles?.full_name}</h2>
                    <a
                      href={`tel:${assignment.orders?.profiles?.phone}`}
                      className="mt-2 flex items-center gap-2 text-xs text-primary"
                    >
                      <Phone className="size-3" />
                      <span dir="ltr">{assignment.orders?.profiles?.phone}</span>
                    </a>
                  </div>
                  <div className="text-left">
                    <div className="font-display text-lg font-bold text-primary">
                      {money(assignment.total_amount)}
                    </div>
                    <div className="mt-1 text-[10px] text-muted-foreground">
                      {assignment.orders?.payment_method === "cash" ? "نقدي" : "آجل"}
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex gap-2 rounded-xl bg-muted p-3 text-xs leading-6">
                  <MapPin className="mt-1 size-4 shrink-0 text-primary" />
                  <div>
                    <strong>{assignment.orders?.shipping_addresses?.branch_name}</strong>
                    <p>
                      {assignment.orders?.shipping_addresses?.governorate}،{" "}
                      {assignment.orders?.shipping_addresses?.city} -{" "}
                      {assignment.orders?.shipping_addresses?.detailed_address}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {assignment.order_items?.map((item) => (
                    <span key={item.id} className="rounded-lg border px-2 py-1 text-[10px]">
                      {item.product_name} × {item.quantity}
                    </span>
                  ))}
                </div>

                {assignment.status === "delivered" ? (
                  <div className="mt-5 flex items-center justify-between rounded-xl bg-success p-3 text-xs text-success-foreground">
                    <span className="flex items-center gap-2">
                      <CheckCircle2 className="size-4" />
                      تم التسليم {assignment.delivered_at ? formatDate(assignment.delivered_at, true) : ""}
                    </span>
                    <strong>تحصلت {money(assignment.cash_collected)}</strong>
                  </div>
                ) : (
                  <div className="mt-5 flex flex-wrap gap-2">
                    <Button
                      className="flex-1"
                      disabled={assignment.status !== "out_for_delivery"}
                      onClick={() => {
                        setSelected(assignment);
                        setCash(
                          String(
                            assignment.orders?.payment_method === "cash"
                              ? assignment.total_amount
                              : assignment.cash_collected
                          )
                        );
                      }}
                    >
                      <CheckCircle2 />
                      تأكيد التسليم والتحصيل
                    </Button>
                    <Button
                      variant="outline"
                      className="border-destructive/40 text-destructive hover:bg-destructive/10"
                      disabled={assignment.status !== "out_for_delivery"}
                      onClick={() => {
                        setReportTarget(assignment);
                        setReason("");
                      }}
                    >
                      <AlertTriangle className="size-4" />
                      تعذّر التسليم
                    </Button>
                    <Button variant="outline" size="icon" asChild aria-label="الاتصال بالعميل">
                      <a href={`tel:${assignment.orders?.profiles?.phone}`}>
                        <Navigation />
                      </a>
                    </Button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* نافذة تأكيد التسليم والتحصيل */}
      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>تأكيد تسليم الطلب</DialogTitle>
            <DialogDescription>
              {selected?.orders?.order_number} - {selected?.orders?.profiles?.full_name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-5">
            <div className="flex justify-between rounded-xl bg-secondary p-4 text-sm">
              <span>قيمة الطلب الفرعي</span>
              <strong>{money(selected?.total_amount ?? 0)}</strong>
            </div>
            <div className="space-y-2">
              <Label htmlFor="cash-collected">المبلغ النقدي المحصل</Label>
              <div className="relative">
                <Banknote className="absolute right-3 top-3 size-4 text-muted-foreground" />
                <Input
                  id="cash-collected"
                  type="number"
                  min="0"
                  max={selected?.total_amount}
                  className="pr-10"
                  value={cash}
                  onChange={(e) => setCash(e.target.value)}
                />
              </div>
              <p className="text-[11px] leading-5 text-muted-foreground">
                عند الحفظ: يرحّل إجمالي الطلب كمدين، والمبلغ المحصل كدائن مع سند قبض.
              </p>
            </div>
            <SubmitButton
              className="w-full"
              loading={deliver.isPending}
              onClick={() => deliver.mutate()}
            >
              <CheckCircle2 />
              تأكيد التسليم وترحيل الحساب
            </SubmitButton>
          </div>
        </DialogContent>
      </Dialog>

      {/* نافذة إبلاغ تعذّر التسليم */}
      <Dialog open={Boolean(reportTarget)} onOpenChange={(open) => !open && setReportTarget(null)}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>إبلاغ عن تعذّر التسليم</DialogTitle>
            <DialogDescription>
              {reportTarget?.orders?.order_number} - {reportTarget?.orders?.profiles?.full_name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="report-reason">سبب تعذّر التسليم</Label>
              <Input
                id="report-reason"
                placeholder="مثال: المحل مغلق، العميل لا يرد، تأجيل للغد..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
            <SubmitButton
              className="w-full"
              variant="destructive"
              loading={reportIssue.isPending}
              onClick={() => reportIssue.mutate()}
            >
              <AlertTriangle className="size-4" />
              إرسال البلاغ
            </SubmitButton>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
