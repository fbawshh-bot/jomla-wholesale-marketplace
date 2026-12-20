import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgePercent, Bell, CheckCheck, FileText, PackageCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { notificationsQuery } from "@/lib/api";
import { formatDate } from "@/lib/marketplace";
import { useAuth } from "@/hooks/use-auth";
import { seo } from "@/lib/seo";
import { EmptyState, ErrorState, LoadingRows, PageTitle } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/notifications")({ head: () => seo("الإشعارات", "تنبيهات تحديثات الطلبات والسندات والعروض الجديدة."), component: NotificationsPage });
function NotificationsPage() {
  const { user } = useAuth(); const queryClient = useQueryClient(); const { data: notifications = [], isLoading, isError, refetch } = useQuery({ ...notificationsQuery(user?.id ?? ""), enabled: Boolean(user) });
  const mark = useMutation({ mutationFn: async (id: string) => { const { error } = await supabase.from("notifications").update({ is_read: true }).eq("id", id); if (error) throw error; }, onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }) });
  const markAll = useMutation({ mutationFn: async () => { if (!user) return; const { error } = await supabase.from("notifications").update({ is_read: true }).eq("user_id", user.id).eq("is_read", false); if (error) throw error; }, onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ["notifications"] }); toast.success("تم تعليم إشعاراتك كمقروءة"); } });
  return <><PageTitle title="الإشعارات" description="آخر أخبار طلباتك وسنداتك والعروض من مورديك." action={<Button variant="outline" onClick={() => markAll.mutate()} disabled={!notifications.some((item) => item.user_id && !item.is_read)}><CheckCheck />تعليم الكل كمقروء</Button>} />
    {isLoading ? <LoadingRows /> : isError ? <ErrorState retry={() => void refetch()} /> : !notifications.length ? <EmptyState title="لا توجد إشعارات" description="ستصلك هنا تحديثات الطلبات والسندات والعروض." /> : <div className="surface-card divide-y overflow-hidden">{notifications.map((item) => { const Icon = item.kind === "offer" ? BadgePercent : item.kind === "receipt" ? FileText : item.kind === "order" ? PackageCheck : Bell; return <button key={item.id} disabled={!item.user_id || item.is_read} onClick={() => mark.mutate(item.id)} className={cn("flex w-full gap-4 p-4 text-right transition-colors hover:bg-muted/50 sm:p-5", !item.is_read && "bg-secondary/40")}><div className={cn("grid size-11 shrink-0 place-items-center rounded-xl", item.kind === "offer" ? "bg-offer text-offer-foreground" : "bg-secondary text-primary")}><Icon /></div><div className="min-w-0 flex-1"><div className="flex items-center gap-2"><h2 className="text-sm font-bold">{item.title}</h2>{!item.is_read && <span className="size-2 rounded-full bg-primary" />}</div><p className="mt-1.5 text-xs leading-6 text-muted-foreground">{item.body}</p><div className="mt-2 text-[10px] text-muted-foreground">{formatDate(item.created_at, true)}</div></div></button>; })}</div>}
  </>;
}
