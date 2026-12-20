import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { Building2, KeyRound, MapPin, Save, ShieldCheck, Store, WalletCards } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { money, roleLabels } from "@/lib/marketplace";
import { seo } from "@/lib/seo";
import { MetricCard, PageTitle, StatusBadge, SubmitButton } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { governorates } from "@/lib/marketplace";

export const Route = createFileRoute("/_authenticated/account")({ head: () => seo("حسابي", "إدارة ملف المتجر وبيانات النشاط والعنوان وحد الائتمان وكلمة المرور."), component: AccountPage });
function AccountPage() {
  const { profile, role, refreshProfile, updatePassword } = useAuth();
  const [governorate, setGovernorate] = useState(profile?.governorate ?? "");
  const saveProfile = useMutation({ mutationFn: async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    const { error } = await supabase.from("profiles").update({ full_name: String(form.get("fullName")), business_activity: String(form.get("businessActivity")), governorate, city: String(form.get("city")), district: String(form.get("district")), street: String(form.get("street")) }).eq("id", profile?.id);
    if (error) throw error;
  }, onSuccess: async () => { await refreshProfile(); toast.success("تم حفظ بيانات الحساب"); }, onError: () => toast.error("تعذر حفظ البيانات") });
  const passwordMutation = useMutation({ mutationFn: async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const form = new FormData(event.currentTarget); const current = String(form.get("currentPassword")); const next = String(form.get("newPassword"));
    if (next.length < 8 || next !== String(form.get("confirmPassword"))) throw new Error("تأكد من كلمة المرور الجديدة وتطابقها"); await updatePassword(current, next);
  }, onSuccess: () => { toast.success("تم تحديث كلمة المرور"); (document.getElementById("password-form") as HTMLFormElement | null)?.reset(); }, onError: (error) => toast.error(error.message) });
  if (!profile) return null;
  return <><PageTitle title="حسابي" description="بيانات متجرك التجارية، حد الائتمان، وإعدادات الدخول الآمنة." />
    <div className="mb-6 grid gap-3 sm:grid-cols-3"><MetricCard label="حد الائتمان المعتمد" value={money(profile.credit_limit)} hint="تحدده إدارة جملة مارت" icon={<WalletCards />} /><MetricCard label="نوع الحساب" value={role ? roleLabels[role] : "عميل"} hint={profile.business_activity} icon={<Store />} tone="navy" /><div className="surface-card p-5"><div className="flex items-center justify-between"><div><div className="text-xs text-muted-foreground">حالة الحساب</div><div className="mt-3"><StatusBadge status={profile.status} /></div></div><div className="grid size-10 place-items-center rounded-xl bg-success text-success-foreground"><ShieldCheck /></div></div><div className="mt-3 text-[11px] text-muted-foreground">حساب معتمد من الإدارة</div></div></div>
    <div className="grid items-start gap-6 xl:grid-cols-[1.4fr_.8fr]"><form onSubmit={(event) => saveProfile.mutate(event)} className="surface-card p-5 sm:p-6"><div className="mb-5 flex items-center gap-2"><Building2 className="size-5 text-primary" /><h2 className="font-display text-base font-bold">الملف التجاري</h2></div><div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2 sm:col-span-2"><Label htmlFor="account-name">اسم المتجر / الاسم التجاري</Label><Input id="account-name" name="fullName" defaultValue={profile.full_name} required /></div><div className="space-y-2"><Label>رقم الهاتف</Label><Input dir="ltr" className="text-left" value={profile.phone} disabled /></div><div className="space-y-2"><Label htmlFor="activity">النشاط التجاري</Label><Input id="activity" name="businessActivity" defaultValue={profile.business_activity} required /></div><div className="space-y-2"><Label>المحافظة</Label><Select value={governorate} onValueChange={setGovernorate}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent>{governorates.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></div><div className="space-y-2"><Label htmlFor="city">المدينة</Label><Input id="city" name="city" defaultValue={profile.city} required /></div><div className="space-y-2"><Label htmlFor="district">المديرية / الحي</Label><Input id="district" name="district" defaultValue={profile.district} /></div><div className="space-y-2"><Label htmlFor="street">الشارع</Label><Input id="street" name="street" defaultValue={profile.street} required /></div></div><SubmitButton type="submit" loading={saveProfile.isPending} className="mt-6"><Save />حفظ التغييرات</SubmitButton></form>
      <form id="password-form" onSubmit={(event) => passwordMutation.mutate(event)} className="surface-card p-5 sm:p-6"><div className="mb-5 flex items-center gap-2"><KeyRound className="size-5 text-primary" /><h2 className="font-display text-base font-bold">تحديث كلمة المرور</h2></div><div className="space-y-4"><div className="space-y-2"><Label htmlFor="currentPassword">كلمة المرور الحالية</Label><Input id="currentPassword" name="currentPassword" type="password" required dir="ltr" /></div><div className="space-y-2"><Label htmlFor="newPassword">كلمة المرور الجديدة</Label><Input id="newPassword" name="newPassword" type="password" required dir="ltr" /></div><div className="space-y-2"><Label htmlFor="confirmPassword">تأكيد كلمة المرور الجديدة</Label><Input id="confirmPassword" name="confirmPassword" type="password" required dir="ltr" /></div><SubmitButton type="submit" variant="outline" loading={passwordMutation.isPending} className="w-full">تحديث كلمة المرور</SubmitButton></div><div className="mt-5 flex gap-2 rounded-xl bg-muted p-3 text-[11px] leading-5 text-muted-foreground"><MapPin className="mt-0.5 size-4 shrink-0" />لتعديل رقم الهاتف أو حد الائتمان، تواصل مع إدارة جملة مارت.</div></form></div>
  </>;
}
