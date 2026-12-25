import { Package, Plus, ShoppingCart, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/hooks/use-cart";
import { money, productImages, relationName, type Product } from "@/lib/marketplace";

export function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  const discount = product.original_price ? Math.round((1 - product.price / product.original_price) * 100) : 0;
  const priceUpdatedRaw = (product as any).price_updated_at ?? (product as any).created_at;
  const priceUpdatedLabel = priceUpdatedRaw
    ? new Date(priceUpdatedRaw).toLocaleDateString("ar-YE", { year: "numeric", month: "short", day: "numeric" })
    : null;

  return <article className="surface-card group flex h-full flex-col overflow-hidden transition-transform duration-300 hover:-translate-y-1">
    <div className="relative aspect-[1.12] overflow-hidden bg-secondary/50">
      <img src={productImages[product.image_key] ?? productImages["rice"]} alt={product.name} loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-105" />
      {discount > 0 && <div className="absolute right-3 top-3 rounded-full bg-offer px-2.5 py-1 text-[10px] font-bold text-offer-foreground shadow-sm">خصم {discount}%</div>}
      {product.stock < 10 && product.stock > 0 && <div className="absolute bottom-3 left-3 rounded-full bg-navy/90 px-2 py-1 text-[9px] text-navy-foreground">بقي {product.stock} فقط</div>}
    </div>
    <div className="flex flex-1 flex-col p-3 sm:p-4">
      <div className="mb-2 flex items-center gap-1.5 text-[10px] text-muted-foreground"><Package className="size-3" /><span className="truncate">{relationName(product.suppliers)}</span></div>
      <h3 className="min-h-10 text-sm font-bold leading-5 sm:text-base">{product.name}</h3>
      <p className="mt-1 text-[10px] text-muted-foreground sm:text-xs">{product.pack_size} · {product.unit}</p>
      <div className="mt-auto pt-4">
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="font-display text-base font-bold text-primary sm:text-lg">{money(product.price)}</span>
          {product.original_price && <span className="text-[10px] text-muted-foreground line-through">{money(product.original_price)}</span>}
        </div>
        {priceUpdatedLabel && (
          <div className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground">
            <Clock className="size-3" />
            <span>آخر تحديث للسعر: {priceUpdatedLabel}</span>
          </div>
        )}
        <Button className="mt-3 h-9 w-full rounded-xl text-xs sm:h-10 sm:text-sm" disabled={product.stock === 0} onClick={() => add(product)}>
          {product.stock === 0 ? "نفد المخزون" : <><ShoppingCart />أضف للعربة<Plus className="mr-auto" /></>}
        </Button>
      </div>
    </div>
  </article>;
}
