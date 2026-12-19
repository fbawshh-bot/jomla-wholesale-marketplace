import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, MapPin, Minus, Plus, ShieldCheck, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { addressesQuery } from "@/lib/api";
import { money, productImages, relationName } from "@/lib/marketplace";
import { useAuth } from "@/hooks/use-auth";
import { useCart } from "@/hooks/use-cart";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { SubmitButton } from "@/components/shared";

export function CartDrawer() {
  const { user } = useAuth();
  const { lines, total, isOpen, setIsOpen, update, remove, clear } = useCart();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data: addresses = [], isLoading } = useQuery({ ...addressesQuery(user?.id ?? ""), enabled: Boolean(user && isOpen) });
  const [addressId, setAddressId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "credit">("cash");
  const groups = lines.reduce<Record<string, typeof lines>>((result, line) => {
    const key = line.product.supplier_id; result[key] = [...(result[key] ?? []), line]; return result;
  }, {});
  const checkout = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("create_marketplace_order", {
        p_address_id: selectedAddress, p_payment_method: paymentMethod, p_notes: "",
        p_items: lines.map((line) => ({ product_id: line.product.id, quantity: line.quantity })),
      });
      if (error) throw new Error(error.message); return data;
    },
    onSuccess: async () => {
      clear(); setIsOpen(false); setAddressId("");
      await queryClient.invalidateQueries({ queryKey: ["orders"] }); await queryClient.invalidateQueries({ queryKey: ["catalog"] });
      toast.success("تم إنشاء الطلب وتقسيمه على الموردين بنجاح"); await navigate({ to: "/orders" });
    },
    onError: (error) => toast.error(error.message),
  });
  const selectedAddress = addressId || addresses.find((item) => item.is_default)?.id || addresses[0]?.id || "";

  return <Sheet open={isOpen} onOpenChange={setIsOpen}><SheetContent side="left" className="flex w-full max-w-xl flex-col p-0" dir="rtl">
    <SheetHeader className="border-b p-5 text-right"><div className="flex items-center gap-3"><div className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground"><ShoppingBag /></div><div><SheetTitle className="font-display text-lg">عربة المشتريات</SheetTitle><SheetDescription className="mt-1">طلب واحد، ومسار مستقل لكل مورد</SheetDescription></div></div></SheetHeader>
    <div className="flex-1 overflow-y-auto p-4 sm:p-5">
      {!lines.length ? <div className="flex h-full flex-col items-center justify-center text-center"><ShoppingBag className="mb-4 size-12 text-muted-foreground/40" /><h3 className="font-display font-bold">عربتك بانتظار منتجاتك</h3><p className="mt-2 text-sm text-muted-foreground">استكشف العروض وأضف احتياجات متجرك.</p><Button className="mt-5" onClick={() => setIsOpen(false)}>متابعة التسوق</Button></div> : <>
        <div className="space-y-5">{Object.entries(groups).map(([supplierId, supplierLines]) => <section key={supplierId} className="overflow-hidden rounded-2xl border bg-card"><div className="flex items-center justify-between bg-secondary/60 px-4 py-3"><div className="text-sm font-bold">{relationName(supplierLines[0]?.product.suppliers) || "مورد جملة مارت"}</div><div className="text-[10px] text-muted-foreground">طلب فرعي مستقل</div></div><div className="divide-y px-4">{supplierLines.map((line) => <div key={line.product.id} className="grid grid-cols-[56px_minmax(0,1fr)_auto] gap-3 py-4"><img src={productImages[line.product.image_key] ?? productImages["rice"]} alt="" className="size-14 rounded-xl object-cover" /><div className="min-w-0"><h4 className="truncate text-sm font-bold">{line.product.name}</h4><div className="mt-1 text-xs text-primary">{money(line.product.price)}</div><div className="mt-2 inline-flex items-center rounded-lg border"><Button variant="ghost" size="icon-xs" aria-label={`زيادة ${line.product.name}`} onClick={() => update(line.product.id, line.quantity + 1)}><Plus /></Button><span className="w-7 text-center text-xs font-bold">{line.quantity}</span><Button variant="ghost" size="icon-xs" aria-label={`إنقاص ${line.product.name}`} onClick={() => update(line.product.id, line.quantity - 1)}><Minus /></Button></div></div><div className="flex flex-col items-end justify-between"><Button variant="ghost" size="icon-sm" className="text-destructive" aria-label={`حذف ${line.product.name}`} onClick={() => remove(line.product.id)}><Trash2 /></Button><div className="text-xs font-bold">{money(line.product.price * line.quantity)}</div></div></div>)}</div></section>)}</div>
        <section className="mt-6 space-y-4 rounded-2xl bg-muted/60 p-4"><h3 className="font-display text-sm font-bold">التوصيل والدفع</h3>
          {!isLoading && !addresses.length && <Alert variant="destructive"><AlertCircle /><AlertDescription className="flex flex-wrap items-center justify-between gap-2">يلزم إضافة عنوان قبل إتمام الطلب.<Link to="/addresses" onClick={() => setIsOpen(false)} className="font-bold underline">إضافة عنوان</Link></AlertDescription></Alert>}
          {addresses.length > 0 && <div className="space-y-2"><Label>عنوان الشحن</Label><Select value={selectedAddress} onValueChange={setAddressId}><SelectTrigger className="h-11 w-full bg-card"><MapPin /><SelectValue placeholder="اختر عنوان الشحن" /></SelectTrigger><SelectContent>{addresses.filter((item) => item.is_active).map((address) => <SelectItem key={address.id} value={address.id}>{address.branch_name} — {address.governorate}، {address.city}</SelectItem>)}</SelectContent></Select></div>}
          <RadioGroup value={paymentMethod} onValueChange={(value) => setPaymentMethod(value as "cash" | "credit")} className="grid grid-cols-2 gap-2"><Label className="flex cursor-pointer items-center gap-2 rounded-xl border bg-card p-3 text-xs"><RadioGroupItem value="cash" />نقداً عند التسليم</Label><Label className="flex cursor-pointer items-center gap-2 rounded-xl border bg-card p-3 text-xs"><RadioGroupItem value="credit" />آجل ضمن حد الائتمان</Label></RadioGroup>
        </section>
      </>}
    </div>
    {lines.length > 0 && <SheetFooter className="border-t bg-card p-5"><div className="mb-2 flex items-center justify-between"><span className="text-sm text-muted-foreground">الإجمالي ({Object.keys(groups).length} موردين)</span><span className="font-display text-xl font-bold text-primary">{money(total)}</span></div><SubmitButton size="lg" className="h-12 w-full rounded-xl" loading={checkout.isPending} disabled={!selectedAddress || isLoading} onClick={() => { if (addressId !== selectedAddress) setAddressId(selectedAddress); if (!selectedAddress) { toast.error("يلزم إضافة عنوان قبل إتمام الطلب"); return; } checkout.mutate(); }}><ShieldCheck />تأكيد الطلب</SubmitButton><p className="text-center text-[10px] text-muted-foreground">بتأكيدك، سيرسل طلب مستقل لكل مورد بالكميات والأسعار الحالية.</p></SheetFooter>}
  </SheetContent></Sheet>;
}
