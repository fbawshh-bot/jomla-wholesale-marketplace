import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Brand, Category, Product, Supplier } from "@/lib/marketplace";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/shared";

const blank = { name: "", description: "", supplier_id: "", category_id: "", brand_id: "", unit: "كرتون", pack_size: "", price: "", original_price: "", stock: "0", image_key: "rice", featured: false, is_active: true };
interface Props { open: boolean; onOpenChange: (open: boolean) => void; product: Product | null; supplierId?: string; suppliers: Supplier[]; categories: Category[]; brands: Brand[] }

export function ProductEditor({ open, onOpenChange, product, supplierId, suppliers, categories, brands }: Props) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(blank);

  useEffect(() => {
    if (open) {
      setForm(
        product
          ? { ...product, price: String(product.price), original_price: product.original_price?.toString() ?? "", stock: String(product.stock) }
          : { ...blank, supplier_id: supplierId ?? suppliers[0]?.id ?? "", category_id: categories[0]?.id ?? "", brand_id: brands[0]?.id ?? "" }
      );
    }
  }, [open, product, supplierId, suppliers, categories, brands]);

  const isSupplierEditingPrice = Boolean(supplierId && product && Number(form.price) !== product.price);

  const save = useMutation({
    mutationFn: async (event: FormEvent) => {
      event.preventDefault();
      const price = Number(form.price);
      const original = form.original_price ? Number(form.original_price) : null;
      if (price < 0 || (original !== null && original < price)) {
        throw new Error("السعر قبل الخصم يجب أن يكون أكبر من السعر النهائي");
      }

      const basePayload = {
        name: form.name,
        description: form.description,
        supplier_id: supplierId ?? form.supplier_id,
        category_id: form.category_id,
        brand_id: form.brand_id,
        unit: form.unit,
        pack_size: form.pack_size,
        original_price: original,
        stock: Number(form.stock),
        image_key: form.image_key,
        featured: form.featured,
        is_active: form.is_active,
      };

      const payload = isSupplierEditingPrice && product
        ? { ...basePayload, price: product.price, pending_price: price, price_status: "pending" }
        : { ...basePayload, price };

      const { error } = product
        ? await supabase.from("products").update(payload as any).eq("id", product.id)
        : await supabase.from("products").insert(payload as any);
      if (error) throw error;
      return { priceSubmittedForReview: isSupplierEditingPrice };
    },
    onSuccess: async (result) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["catalog"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-products"] }),
        queryClient.invalidateQueries({ queryKey: ["supplier-products"] }),
      ]);
      onOpenChange(false);
      if (result.priceSubmittedForReview) {
        toast.success("تم حفظ المنتج وإرسال السعر الجديد للمراجعة من الإدارة");
      } else {
        toast.success(product ? "تم تحديث المنتج" : "تمت إضافة المنتج");
      }
    },
    onError: (error) => toast.error(error.message || "تعذر حفظ المنتج"),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl" dir="rtl">
        <DialogHeader>
          <DialogTitle>{product ? "تعديل المنتج" : "إضافة منتج جديد"}</DialogTitle>
          <DialogDescription>
            {supplierId && product
              ? "عند تعديل السعر النهائي، سيُرسل للمراجعة من الإدارة ولن يتغير أمام التجار حتى يتم اعتماده."
              : "السعر النهائي هو ما يدفعه التاجر عند إنشاء الطلب."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={(event) => save.mutate(event)} className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="product-name">اسم المنتج</Label>
            <Input id="product-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="product-description">الوصف</Label>
            <Textarea id="product-description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          {!supplierId && (
            <div className="space-y-2 sm:col-span-2">
              <Label>المورد</Label>
              <Select value={form.supplier_id} onValueChange={(value) => setForm({ ...form, supplier_id: value })}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{suppliers.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-2">
            <Label>التصنيف</Label>
            <Select value={form.category_id} onValueChange={(value) => setForm({ ...form, category_id: value })}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>{categories.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>العلامة التجارية</Label>
            <Select value={form.brand_id} onValueChange={(value) => setForm({ ...form, brand_id: value })}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>{brands.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="product-unit">وحدة البيع</Label>
            <Input id="product-unit" required value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="product-pack">تفاصيل العبوة</Label>
            <Input id="product-pack" required placeholder="12 × 1 كجم" value={form.pack_size} onChange={(e) => setForm({ ...form, pack_size: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="product-price">السعر النهائي</Label>
            <Input id="product-price" type="number" min="0" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            {isSupplierEditingPrice && (
              <p className="text-[11px] font-medium text-amber-600">سيُرسل هذا السعر الجديد للاعتماد من الإدارة.</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="product-original">السعر قبل الخصم</Label>
            <Input id="product-original" type="number" min="0" value={form.original_price} onChange={(e) => setForm({ ...form, original_price: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="product-stock">المخزون المتاح</Label>
            <Input id="product-stock" type="number" min="0" required value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label>صورة المنتج</Label>
            <Select value={form.image_key} onValueChange={(value) => setForm({ ...form, image_key: value })}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="rice">أرز وحبوب ومعلبات</SelectItem>
                <SelectItem value="oil">زيوت ومعلبات</SelectItem>
                <SelectItem value="dairy">ألبان وأجبان</SelectItem>
                <SelectItem value="coffee">شاي وقهوة</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Label className="flex items-center justify-between rounded-xl border p-3">
            منتج مميز<Switch checked={form.featured} onCheckedChange={(checked) => setForm({ ...form, featured: checked })} />
          </Label>
          <Label className="flex items-center justify-between rounded-xl border p-3">
            نشط في الكتالوج<Switch checked={form.is_active} onCheckedChange={(checked) => setForm({ ...form, is_active: checked })} />
          </Label>
          <SubmitButton type="submit" loading={save.isPending} className="sm:col-span-2">
            {isSupplierEditingPrice ? "حفظ وإرسال السعر للمراجعة" : "حفظ المنتج"}
          </SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
