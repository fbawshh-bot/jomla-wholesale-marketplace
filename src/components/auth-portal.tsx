import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "@tanstack/react-router";
import { Building2, Eye, EyeOff, Factory, HeartHandshake, LockKeyhole, Phone, Store, Truck, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/brand";
import { SubmitButton } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth, type RegistrationInput } from "@/hooks/use-auth";
import { governorates, roleLabels, type Role } from "@/lib/marketplace";
import { cn } from "@/lib/utils";

const accountTypes: { value: RegistrationInput["accountType"]; label: string; description: string; icon: typeof Store }[] = [
  { value: "retailer", label: "عميل", description: "متجر وبقالة", icon: Store },
  { value: "supplier", label: "مورد / مصنع", description: "توريد وتوزيع", icon: Factory },
  { value: "family_producer", label: "أسر منتجة", description: "منتجات محلية", icon: HeartHandshake },
  { value: "delivery", label: "مندوب توزيع", description: "تسليم وتحصيل", icon: Truck },
];

const demos: { role: Role; phone: string; label: string }[] = [
  { role: "retailer", phone: "770000002", label: "تجربة العميل" },
  { role: "supplier", phone: "770000003", label: "تجربة المورد" },
  { role: "delivery", phone: "770000004", label: "تجربة الموزع" },
  { role: "admin", phone: "770000001", label: "تجربة الإدارة" },
];

export function AuthPortal({ initialMode = "login", initialType }: { initialMode?: "login" | "register"; initialType?: string | undefined }) {
  const { signIn, register, user, profile, role } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [accountType, setAccountType] = useState<RegistrationInput["accountType"]>(initialType === "delivery" ? "delivery" : initialType === "family_producer" ? "family_producer" : initialType === "supplier" || initialType === "socotra" ? "supplier" : "retailer");

  const destination = (role: Role | null) => role === "admin" ? "/admin" : role === "delivery" ? "/delivery" : role === "supplier" || role === "family_producer" ? "/supplier" : "/dashboard";

  if (user) return <Navigate to={destination(role)} />;

  async function handleLogin(event: FormEvent) {
    event.preventDefault(); setLoading(true);
    try { const nextRole = await signIn(phone, password); toast.success("مرحباً بك في جملة مارت"); await navigate({ to: destination(nextRole) }); }
    catch (error) { toast.error(error instanceof Error ? error.message : "تعذر تسجيل الدخول"); }
    finally { setLoading(false); }
  }

  async function handleDemo(role: Role, demoPhone: string) {
    setLoading(true);
    try { await signIn(demoPhone, "Jomla2026"); await navigate({ to: destination(role) }); }
    catch (error) { toast.error(error instanceof Error ? error.message : "الحساب التجريبي غير جاهز"); }
    finally { setLoading(false); }
  }

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    const nextPassword = String(form.get("password")); const confirmation = String(form.get("confirmPassword"));
    if (nextPassword.length < 8) { toast.error("كلمة المرور يجب أن تكون 8 أحرف على الأقل"); return; }
    if (nextPassword !== confirmation) { toast.error("كلمتا المرور غير متطابقتين"); return; }
    const input: RegistrationInput = {
      fullName: String(form.get("fullName")), phone: String(form.get("phone")), password: nextPassword,
      accountType, governorate: String(form.get("governorate") ?? ""), city: String(form.get("city")),
      district: String(form.get("district")), street: String(form.get("street")), businessActivity: String(form.get("businessActivity")),
    };
    setLoading(true);
    try { await register(input); toast.success("تم إنشاء حسابك وهو الآن بانتظار الاعتماد"); await navigate({ to: "/dashboard" }); }
    catch (error) { toast.error(error instanceof Error ? error.message : "تعذر إنشاء الحساب"); }
    finally { setLoading(false); }
  }

  return <main dir="rtl" className="auth-pattern min-h-screen premium-gradient px-4 py-6 sm:px-6 lg:py-10">
    <div className="mx-auto max-w-6xl">
      <header className="mb-7 flex items-center justify-between text-primary-foreground"><Logo inverse /><div className="hidden items-center gap-2 rounded-full border border-primary-foreground/15 bg-primary-foreground/10 px-4 py-2 text-xs sm:flex"><span className="size-2 rounded-full bg-primary-glow" />منصة الجملة الأكثر قرباً لمتجرك</div></header>
      <div className="grid items-center gap-8 lg:grid-cols-[1fr_1.05fr] lg:gap-14">
        <section className="hidden text-primary-foreground lg:block">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary-foreground/15 bg-primary-foreground/10 px-3 py-1.5 text-xs">توريد أذكى. تجارة أوسع.</div>
          <h1 className="font-display text-4xl font-bold leading-[1.55]">كل احتياجات متجرك،<br /><span className="text-primary-glow">من مكان واحد.</span></h1>
          <p className="mt-5 max-w-md text-base leading-8 text-primary-foreground/70">ربط مباشر بين المصنعين والموردين ومتاجر التجزئة، مع طلبات مستقلة لكل مورد وتوزيع وتحصيل في منصة واحدة.</p>
          <div className="mt-9 grid grid-cols-3 gap-3">{[["+١٦","منتج جملة"],["٤","موردون"],["٧","مراحل تتبع"]].map(([value,label]) => <div key={label} className="rounded-2xl border border-primary-foreground/10 bg-primary-foreground/5 p-4"><div className="font-display text-2xl font-bold">{value}</div><div className="mt-1 text-xs text-primary-foreground/60">{label}</div></div>)}</div>
        </section>
        <section className="rounded-3xl bg-card p-5 shadow-2xl sm:p-8">
          <div className="text-center"><h2 className="font-display text-xl font-bold sm:text-2xl">بوابة الدخول الموحدة</h2><p className="mt-2 text-sm text-muted-foreground">منصة جملة مارت الإلكترونية</p></div>
          <Tabs value={tab} onValueChange={setTab} className="mt-6"><TabsList className="grid h-12 w-full grid-cols-2 rounded-xl bg-muted p-1"><TabsTrigger value="login" className="rounded-lg">تسجيل الدخول</TabsTrigger><TabsTrigger value="register" className="rounded-lg">حساب جديد</TabsTrigger></TabsList></Tabs>
          {tab === "login" ? <form onSubmit={handleLogin} className="mt-6 space-y-5">
            <div className="space-y-2"><Label htmlFor="login-phone">رقم الهاتف</Label><div className="relative"><Phone className="absolute right-3 top-3 size-4 text-muted-foreground" /><Input id="login-phone" required inputMode="tel" dir="ltr" placeholder="77xxxxxxx" className="h-11 pr-10 text-left" value={phone} onChange={(e) => setPhone(e.target.value)} /></div></div>
            <div className="space-y-2"><div className="flex items-center justify-between"><Label htmlFor="login-password">كلمة المرور</Label><span className="text-[11px] text-muted-foreground">8 أحرف على الأقل</span></div><div className="relative"><LockKeyhole className="absolute right-3 top-3 size-4 text-muted-foreground" /><Input id="login-password" required type={showPassword ? "text" : "password"} dir="ltr" className="h-11 px-10 text-left" value={password} onChange={(e) => setPassword(e.target.value)} /><button type="button" aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"} onClick={() => setShowPassword(!showPassword)} className="absolute left-3 top-3 text-muted-foreground">{showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></div></div>
            <SubmitButton loading={loading} size="lg" className="h-12 w-full rounded-xl text-base">دخول للوحة التحكم</SubmitButton>
            <div className="relative py-1 text-center text-[11px] text-muted-foreground before:absolute before:inset-x-0 before:top-1/2 before:-z-0 before:h-px before:bg-border"><span className="relative z-10 bg-card px-3">أو جرّب المنصة مباشرة</span></div>
            <div className="grid grid-cols-2 gap-2">{demos.map((demo) => <Button key={demo.phone} type="button" variant="outline" size="sm" disabled={loading} onClick={() => void handleDemo(demo.role, demo.phone)}>{demo.label}</Button>)}</div>
            <p className="text-center text-[10px] leading-5 text-muted-foreground">حسابات العرض بكلمة مرور موحدة: Jomla2026</p>
          </form> : <form onSubmit={handleRegister} className="mt-6 space-y-5">
            <div><Label className="mb-3 block">نوع الحساب</Label><div className="grid grid-cols-2 gap-2.5">{accountTypes.map((type) => { const Icon = type.icon; const selected = accountType === type.value; return <button key={type.value} type="button" onClick={() => setAccountType(type.value)} className={cn("rounded-xl border p-3 text-right transition-colors", selected ? "border-primary bg-secondary ring-1 ring-primary" : "bg-card hover:bg-accent")}><Icon className={cn("mb-2 size-5", selected ? "text-primary" : "text-muted-foreground")} /><div className="text-sm font-bold">{type.label}</div><div className="mt-0.5 text-[10px] text-muted-foreground">{type.description}</div></button>; })}</div></div>
            <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2 sm:col-span-2"><Label htmlFor="fullName">الاسم الكامل / الاسم التجاري</Label><Input id="fullName" name="fullName" required placeholder="مثال: بقالة النور" /></div><div className="space-y-2"><Label htmlFor="phone">رقم الهاتف</Label><Input id="phone" name="phone" required inputMode="tel" dir="ltr" className="text-left" placeholder="77xxxxxxx" /></div><div className="space-y-2"><Label htmlFor="businessActivity">النشاط التجاري</Label><Input id="businessActivity" name="businessActivity" required placeholder="بقالة، سوبرماركت" /></div><div className="space-y-2"><Label htmlFor="register-password">كلمة المرور</Label><Input id="register-password" name="password" required type="password" dir="ltr" /></div><div className="space-y-2"><Label htmlFor="confirmPassword">تأكيد كلمة المرور</Label><Input id="confirmPassword" name="confirmPassword" required type="password" dir="ltr" /></div></div>
            <div className="rounded-2xl bg-muted/60 p-4"><div className="mb-3 flex items-center gap-2 text-sm font-bold"><Building2 className="size-4 text-primary" />العنوان التجاري</div><div className="grid gap-3 sm:grid-cols-2"><div><Select name="governorate" required><SelectTrigger className="w-full bg-card"><SelectValue placeholder="المحافظة" /></SelectTrigger><SelectContent>{governorates.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></div><Input name="city" required placeholder="المدينة" /><Input name="district" placeholder="المديرية / الحي" /><Input name="street" required placeholder="الشارع" /></div></div>
            <div className="rounded-xl border border-offer/60 bg-offer/15 p-3 text-xs leading-6 text-offer-foreground">سيكون حسابك بانتظار اعتماد إدارة جملة مارت قبل استخدام لوحة التحكم.</div>
            <SubmitButton loading={loading} size="lg" className="h-12 w-full rounded-xl"><UserRound />تسجيل الحساب الآن</SubmitButton>
          </form>}
        </section>
      </div>
      <footer className="mt-8 text-center text-xs text-primary-foreground/45">جملة مارت © ٢٠٢٦ — شراكة تنمو بثقة</footer>
    </div>
  </main>;
}
