import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import type { Product } from "@/lib/marketplace";

export interface CartLine { product: Product; quantity: number }

interface CartContextValue {
  lines: CartLine[];
  count: number;
  total: number;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  add: (product: Product, quantity?: number) => void;
  update: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const add = (product: Product, quantity = 1) => {
    if (product.stock < 1) { toast.error("هذا المنتج غير متوفر حالياً"); return; }
    setLines((current) => {
      const existing = current.find((line) => line.product.id === product.id);
      if (existing) return current.map((line) => line.product.id === product.id ? { ...line, quantity: Math.min(product.stock, line.quantity + quantity) } : line);
      return [...current, { product, quantity: Math.min(quantity, product.stock) }];
    });
    toast.success(`أضيف «${product.name}» إلى العربة`);
  };
  const update = (productId: string, quantity: number) => setLines((current) => current.map((line) => line.product.id === productId ? { ...line, quantity: Math.max(1, Math.min(line.product.stock, quantity)) } : line));
  const remove = (productId: string) => setLines((current) => current.filter((line) => line.product.id !== productId));
  const value = useMemo(() => ({ lines, count: lines.reduce((sum, line) => sum + line.quantity, 0), total: lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0), isOpen, setIsOpen, add, update, remove, clear: () => setLines([]) }), [lines, isOpen]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used within CartProvider");
  return value;
}
