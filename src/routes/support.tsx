import { type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Headphones, MessageSquareText, Send } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { ticketsQuery } from "@/lib/api";
import { formatDate } from "@/lib/marketplace";
import { useAuth } from "@/hooks/use-auth";
import { seo } from "@/lib/seo";
import { EmptyState, ErrorState, LoadingRows, PageTitle, SubmitButton } from "@/components/shared";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/support")({ head: () => seo("تواصل معنا", "إرسال استفسار لفريق جملة مارت ومتابعة الردود والرسائل السابقة."), component: SupportPage });
function SupportPage() {
  const { user } = useAuth(); const queryClient = useQueryClient(); const { data: tickets = [], isLoading, isError, refetch } = useQuery({ ...ticketsQuery(user?.id), enabled: Boolean(user) });
  const send = useMutation({ mutationFn: async (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); if (!user) return; const formElement = event.currentTarget; const form = new FormData(formElement); const { error } = await supabase.from("support_tickets").insert({ user_id: user.id, subject: String(form.get("subject")), message: String(form.get("message")), is_active: form.get("is_active") === "on" }); if (error) throw error; formElement.reset(); }, onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["tickets"] }); toast.success("وصلت رسالتك إلى فريق جملة مارت"); }, onError: () => toast.error("تعذر إرسال الرسالة") });
  return <><PageTitle title="تواصل معنا" description="فريق جملة مارت هنا لمساعدتك في الطلبات والحساب والتوريد." /><div className="grid items-start gap-6 lg:grid-cols-[.85fr_1.15fr]"><form onSubmit={(event) => send.mutate(event)} className="surface-card p-5 sm:p-6"><div className="mb-5 flex items-center gap-3"><div className="grid size-11 place-items-center rounded-xl bg-primary text-primary-foreground"><Headphones /></div><div><h2 className="font-display text-base font-bold">رسالة جديدة</h2><p className="mt-1 text-xs text-muted-foreground">نراجع الرسائل من لوحة الإدارة</p></div></div><div className="space-y-4"><div className="space-y-2"><Label htmlFor="ticket-subject">عنوان الرسالة *</Label><Input id="ticket-subject" name="subject" required placeholder="بم يمكننا مساعدتك؟" /></div><div className="space-y-2"><Label htmlFor="ticket-message">الرسالة *</Label><Textarea id="ticket-message" name="message" required rows={6} placeholder="اكتب تفاصيل استفسارك..." /></div><Label className="flex items-center justify-between rounded-xl border p-3 text-xs">السجل نشط<Switch name="is_active" defaultChecked /></Label><SubmitButton type="submit" loading={send.isPending} className="w-full"><Send />إرسال الرسالة</SubmitButton></div></form><section><div className="mb-4 flex items-center gap-2"><MessageSquareText className="size-5 text-primary" /><h2 className="font-display text-base font-bold">الرسائل السابقة</h2></div>{isLoading ? <LoadingRows /> : isError ? <ErrorState retry={() => void refetch()} /> : !tickets.length ? <EmptyState title="لا توجد رسائل سابقة" description="أرسل أول رسالة وسيظهر رد الفريق هنا." /> : <div className="space-y-4">{tickets.map((ticket) => <article key={ticket.id} className="surface-card p-5"><div className="flex items-center justify-between gap-3"><h3 className="text-sm font-bold">{ticket.subject}</h3><span className="text-[10px] text-muted-foreground">{formatDate(ticket.created_at)}</span></div><p className="mt-3 text-xs leading-6 text-muted-foreground">{ticket.message}</p>{ticket.admin_reply ? <div className="mt-4 rounded-xl bg-secondary p-4"><div className="flex items-center gap-2 text-xs font-bold text-primary"><CheckCircle2 className="size-4" />رد جملة مارت</div><p className="mt-2 text-xs leading-6">{ticket.admin_reply}</p><div className="mt-2 text-[10px] text-muted-foreground">{ticket.replied_at ? formatDate(ticket.replied_at) : ""}</div></div> : <div className="mt-4 text-[10px] text-muted-foreground">بانتظار رد الفريق</div>}</article>)}</div>}</section></div></>;
}
