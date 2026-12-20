import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageSquareReply, Send, UserRound } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { ticketsQuery } from "@/lib/api";
import { formatDate, type SupportTicket } from "@/lib/marketplace";
import { seo } from "@/lib/seo";
import { EmptyState, ErrorState, LoadingRows, PageTitle, SubmitButton } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/admin/support")({ head: () => seo("ردود الدعم", "الرد على رسائل العملاء والموردين وإدارة حالة تذاكر الدعم."), component: SupportAdminPage });
function SupportAdminPage() {
  const queryClient = useQueryClient(); const { data: tickets = [], isLoading, isError, refetch } = useQuery(ticketsQuery()); const [selected, setSelected] = useState<SupportTicket | null>(null); const [reply, setReply] = useState(""); const [active, setActive] = useState(true);
  const save = useMutation({ mutationFn: async () => { if (!selected || !reply.trim()) return; const { error } = await supabase.from("support_tickets").update({ admin_reply: reply.trim(), replied_at: new Date().toISOString(), is_active: active }).eq("id", selected.id); if (error) throw error; }, onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["tickets"] }); setSelected(null); toast.success("تم إرسال الرد وإشعار صاحب الرسالة"); }, onError: () => toast.error("تعذر حفظ الرد") });
  return <><PageTitle title="ردود الدعم" description="راجع استفسارات العملاء والموردين والموزعين وأرسل رداً موثقاً." />{isLoading ? <LoadingRows /> : isError ? <ErrorState retry={() => void refetch()} /> : !tickets.length ? <EmptyState title="لا توجد رسائل" /> : <div className="grid items-start gap-4 lg:grid-cols-2">{tickets.map((ticket) => <article key={ticket.id} className="surface-card p-5"><div className="flex items-start justify-between gap-3"><div><h2 className="font-display text-sm font-bold">{ticket.subject}</h2><p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground"><UserRound className="size-3" />{ticket.profiles?.full_name} · {formatDate(ticket.created_at,true)}</p></div><span className={`rounded-full px-2 py-1 text-[10px] ${ticket.is_active ? "bg-success text-success-foreground" : "bg-muted text-muted-foreground"}`}>{ticket.is_active ? "نشط" : "مغلق"}</span></div><p className="mt-4 rounded-xl bg-muted p-4 text-xs leading-7">{ticket.message}</p>{ticket.admin_reply && <div className="mt-3 rounded-xl bg-secondary p-4 text-xs leading-7"><strong className="text-primary">الرد الحالي:</strong><p className="mt-1">{ticket.admin_reply}</p></div>}<Button variant="outline" className="mt-4" onClick={() => { setSelected(ticket); setReply(ticket.admin_reply ?? ""); setActive(ticket.is_active); }}><MessageSquareReply />{ticket.admin_reply ? "تعديل الرد" : "الرد على الرسالة"}</Button></article>)}</div>}<Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}><DialogContent dir="rtl"><DialogHeader><DialogTitle>الرد على: {selected?.subject}</DialogTitle></DialogHeader><div className="space-y-4"><div className="space-y-2"><Label htmlFor="admin-reply">نص الرد</Label><Textarea id="admin-reply" rows={6} value={reply} onChange={(e) => setReply(e.target.value)} /></div><Label className="flex items-center justify-between rounded-xl border p-3 text-xs">السجل نشط<Switch checked={active} onCheckedChange={setActive} /></Label><SubmitButton className="w-full" loading={save.isPending} disabled={!reply.trim()} onClick={() => save.mutate()}><Send />حفظ وإرسال الرد</SubmitButton></div></DialogContent></Dialog></>;
}
