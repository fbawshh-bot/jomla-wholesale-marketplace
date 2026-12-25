-- 1. إضافة أعمدة اعتماد الأسعار وتاريخ التحديث إلى جدول المنتجات
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS price_status text NOT NULL DEFAULT 'approved'
    CHECK (price_status IN ('pending_approval', 'approved', 'rejected')),
  ADD COLUMN IF NOT EXISTS pending_price numeric(14,2)
    CHECK (pending_price IS NULL OR pending_price >= 0),
  ADD COLUMN IF NOT EXISTS price_updated_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS rejection_reason text;

-- 2. فهرس لتسريع استعلامات الإدارة للأسعار بانتظار الاعتماد
CREATE INDEX IF NOT EXISTS products_price_status_idx
  ON public.products(price_status);

-- 3. دالة وتريجر: عند قيام المورد بتعديل السعر أو إضافة منتج، يُحدّث تاريخ السعر
CREATE OR REPLACE FUNCTION public.handle_product_price_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF (TG_OP = 'UPDATE' AND NEW.price IS DISTINCT FROM OLD.price) THEN
    NEW.price_updated_at := now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_product_price_updated_at ON public.products;
CREATE TRIGGER trg_product_price_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_product_price_update();
