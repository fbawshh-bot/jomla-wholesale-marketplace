CREATE TYPE public.app_role AS ENUM ('admin', 'retailer', 'supplier', 'family_producer', 'delivery');

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  phone text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','rejected')),
  governorate text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  district text NOT NULL DEFAULT '',
  street text NOT NULL DEFAULT '',
  business_activity text NOT NULL DEFAULT '',
  credit_limit numeric(14,2) NOT NULL DEFAULT 0 CHECK (credit_limit >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE INDEX user_roles_user_id_idx ON public.user_roles(user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE POLICY profiles_select ON public.profiles FOR SELECT TO authenticated
USING (id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY profiles_update ON public.profiles FOR UPDATE TO authenticated
USING (id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')))
WITH CHECK (id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY user_roles_select ON public.user_roles FOR SELECT TO authenticated
USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY user_roles_admin_insert ON public.user_roles FOR INSERT TO authenticated
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY user_roles_admin_update ON public.user_roles FOR UPDATE TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY user_roles_admin_delete ON public.user_roles FOR DELETE TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE requested_role public.app_role;
BEGIN
  requested_role := CASE NEW.raw_user_meta_data->>'account_type'
    WHEN 'supplier' THEN 'supplier'::public.app_role
    WHEN 'family_producer' THEN 'family_producer'::public.app_role
    WHEN 'delivery' THEN 'delivery'::public.app_role
    ELSE 'retailer'::public.app_role END;
  INSERT INTO public.profiles (id, full_name, phone, governorate, city, district, street, business_activity)
  VALUES (NEW.id, COALESCE(NULLIF(NEW.raw_user_meta_data->>'full_name',''), 'مستخدم جملة مارت'),
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'phone',''), NEW.id::text),
    COALESCE(NEW.raw_user_meta_data->>'governorate',''), COALESCE(NEW.raw_user_meta_data->>'city',''),
    COALESCE(NEW.raw_user_meta_data->>'district',''), COALESCE(NEW.raw_user_meta_data->>'street',''),
    COALESCE(NEW.raw_user_meta_data->>'business_activity',''));
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, requested_role);
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.protect_profile_business_fields()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (select auth.uid()) IS NOT NULL AND NOT public.has_role((select auth.uid()), 'admin') THEN
    NEW.status := OLD.status;
    NEW.credit_limit := OLD.credit_limit;
    NEW.phone := OLD.phone;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER protect_profile_fields BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.protect_profile_business_fields();

CREATE TABLE public.suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  governorate text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  rating numeric(2,1) NOT NULL DEFAULT 5,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.suppliers TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.suppliers TO authenticated;
GRANT ALL ON public.suppliers TO service_role;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
CREATE INDEX suppliers_owner_id_idx ON public.suppliers(owner_id);
CREATE POLICY suppliers_public_read ON public.suppliers FOR SELECT TO anon USING (is_active = true);
CREATE POLICY suppliers_authenticated_read ON public.suppliers FOR SELECT TO authenticated
USING (is_active = true OR owner_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY suppliers_admin_insert ON public.suppliers FOR INSERT TO authenticated
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY suppliers_update ON public.suppliers FOR UPDATE TO authenticated
USING (owner_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')))
WITH CHECK (owner_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY suppliers_admin_delete ON public.suppliers FOR DELETE TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE TABLE public.categories (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL UNIQUE, icon text NOT NULL DEFAULT 'Package', is_active boolean NOT NULL DEFAULT true);
CREATE TABLE public.brands (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL UNIQUE, is_active boolean NOT NULL DEFAULT true);
GRANT SELECT ON public.categories, public.brands TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.categories, public.brands TO authenticated;
GRANT ALL ON public.categories, public.brands TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
CREATE POLICY categories_read ON public.categories FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY brands_read ON public.brands FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY categories_admin_write ON public.categories FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY categories_admin_update ON public.categories FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY categories_admin_delete ON public.categories FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY brands_admin_write ON public.brands FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY brands_admin_update ON public.brands FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY brands_admin_delete ON public.brands FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id uuid NOT NULL REFERENCES public.suppliers(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.categories(id),
  brand_id uuid NOT NULL REFERENCES public.brands(id),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  unit text NOT NULL,
  pack_size text NOT NULL,
  price numeric(14,2) NOT NULL CHECK (price >= 0),
  original_price numeric(14,2) CHECK (original_price IS NULL OR original_price >= price),
  stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  image_key text NOT NULL DEFAULT 'rice',
  featured boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE INDEX products_supplier_id_idx ON public.products(supplier_id);
CREATE INDEX products_category_id_idx ON public.products(category_id);
CREATE INDEX products_brand_id_idx ON public.products(brand_id);
CREATE INDEX products_catalog_idx ON public.products(is_active, created_at DESC);
CREATE POLICY products_public_read ON public.products FOR SELECT TO anon USING (is_active = true);
CREATE POLICY products_authenticated_read ON public.products FOR SELECT TO authenticated
USING (is_active = true OR supplier_id IN (SELECT id FROM public.suppliers WHERE owner_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY products_supplier_insert ON public.products FOR INSERT TO authenticated
WITH CHECK (supplier_id IN (SELECT id FROM public.suppliers WHERE owner_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY products_supplier_update ON public.products FOR UPDATE TO authenticated
USING (supplier_id IN (SELECT id FROM public.suppliers WHERE owner_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')))
WITH CHECK (supplier_id IN (SELECT id FROM public.suppliers WHERE owner_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY products_supplier_delete ON public.products FOR DELETE TO authenticated
USING (supplier_id IN (SELECT id FROM public.suppliers WHERE owner_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')));

CREATE TABLE public.shipping_addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), retailer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  branch_name text NOT NULL, recipient_name text NOT NULL, phone text NOT NULL, country text NOT NULL DEFAULT 'اليمن',
  governorate text NOT NULL, city text NOT NULL, district text NOT NULL DEFAULT '', detailed_address text NOT NULL,
  latitude numeric(10,7), longitude numeric(10,7), is_default boolean NOT NULL DEFAULT false, is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.shipping_addresses TO authenticated;
GRANT ALL ON public.shipping_addresses TO service_role;
ALTER TABLE public.shipping_addresses ENABLE ROW LEVEL SECURITY;
CREATE INDEX shipping_addresses_retailer_idx ON public.shipping_addresses(retailer_id, created_at DESC);
CREATE POLICY addresses_select ON public.shipping_addresses FOR SELECT TO authenticated USING (retailer_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY addresses_insert ON public.shipping_addresses FOR INSERT TO authenticated WITH CHECK (retailer_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY addresses_update ON public.shipping_addresses FOR UPDATE TO authenticated USING (retailer_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin'))) WITH CHECK (retailer_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY addresses_delete ON public.shipping_addresses FOR DELETE TO authenticated USING (retailer_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));

CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_number text NOT NULL UNIQUE, retailer_id uuid NOT NULL REFERENCES public.profiles(id),
  address_id uuid NOT NULL REFERENCES public.shipping_addresses(id), payment_method text NOT NULL CHECK (payment_method IN ('cash','credit')),
  notes text NOT NULL DEFAULT '', total_amount numeric(14,2) NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE INDEX orders_retailer_created_idx ON public.orders(retailer_id, created_at DESC);
CREATE INDEX orders_address_id_idx ON public.orders(address_id);
CREATE POLICY orders_select ON public.orders FOR SELECT TO authenticated USING (retailer_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));

CREATE TABLE public.sub_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  supplier_id uuid NOT NULL REFERENCES public.suppliers(id), delivery_agent_id uuid REFERENCES public.profiles(id),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','prepared','sent','received_hub','out_for_delivery','delivered','cancelled')),
  total_amount numeric(14,2) NOT NULL, cash_collected numeric(14,2) NOT NULL DEFAULT 0 CHECK (cash_collected >= 0),
  delivered_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.sub_orders TO authenticated;
GRANT ALL ON public.sub_orders TO service_role;
ALTER TABLE public.sub_orders ENABLE ROW LEVEL SECURITY;
CREATE INDEX sub_orders_order_id_idx ON public.sub_orders(order_id);
CREATE INDEX sub_orders_supplier_status_idx ON public.sub_orders(supplier_id, status);
CREATE INDEX sub_orders_agent_status_idx ON public.sub_orders(delivery_agent_id, status);
CREATE POLICY sub_orders_select ON public.sub_orders FOR SELECT TO authenticated USING (
  supplier_id IN (SELECT id FROM public.suppliers WHERE owner_id = (select auth.uid())) OR delivery_agent_id = (select auth.uid()) OR
  order_id IN (SELECT id FROM public.orders WHERE retailer_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY sub_orders_update ON public.sub_orders FOR UPDATE TO authenticated USING (
  supplier_id IN (SELECT id FROM public.suppliers WHERE owner_id = (select auth.uid())) OR delivery_agent_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')))
WITH CHECK (supplier_id IN (SELECT id FROM public.suppliers WHERE owner_id = (select auth.uid())) OR delivery_agent_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));

CREATE TABLE public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), sub_order_id uuid NOT NULL REFERENCES public.sub_orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL, product_name text NOT NULL, unit text NOT NULL,
  unit_price numeric(14,2) NOT NULL, quantity integer NOT NULL CHECK (quantity > 0)
);
GRANT SELECT ON public.order_items TO authenticated;
GRANT ALL ON public.order_items TO service_role;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
CREATE INDEX order_items_sub_order_idx ON public.order_items(sub_order_id);
CREATE INDEX order_items_product_idx ON public.order_items(product_id);
CREATE POLICY order_items_select ON public.order_items FOR SELECT TO authenticated USING (sub_order_id IN (SELECT id FROM public.sub_orders));

CREATE TABLE public.returns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), return_number text NOT NULL UNIQUE, order_id uuid NOT NULL REFERENCES public.orders(id),
  retailer_id uuid NOT NULL REFERENCES public.profiles(id), status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','prepared','preparing','shipped','received','delivered','approved','rejected','cancelled')),
  reason text NOT NULL, total_amount numeric(14,2) NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.returns TO authenticated;
GRANT UPDATE ON public.returns TO authenticated;
GRANT ALL ON public.returns TO service_role;
ALTER TABLE public.returns ENABLE ROW LEVEL SECURITY;
CREATE INDEX returns_retailer_created_idx ON public.returns(retailer_id, created_at DESC);
CREATE INDEX returns_order_id_idx ON public.returns(order_id);
CREATE POLICY returns_select ON public.returns FOR SELECT TO authenticated USING (retailer_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY returns_insert ON public.returns FOR INSERT TO authenticated WITH CHECK (retailer_id = (select auth.uid()));
CREATE POLICY returns_admin_update ON public.returns FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

CREATE TABLE public.return_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), return_id uuid NOT NULL REFERENCES public.returns(id) ON DELETE CASCADE,
  order_item_id uuid NOT NULL REFERENCES public.order_items(id), quantity integer NOT NULL CHECK (quantity > 0), amount numeric(14,2) NOT NULL
);
GRANT SELECT, INSERT ON public.return_items TO authenticated;
GRANT ALL ON public.return_items TO service_role;
ALTER TABLE public.return_items ENABLE ROW LEVEL SECURITY;
CREATE INDEX return_items_return_idx ON public.return_items(return_id);
CREATE INDEX return_items_order_item_idx ON public.return_items(order_item_id);
CREATE POLICY return_items_select ON public.return_items FOR SELECT TO authenticated USING (return_id IN (SELECT id FROM public.returns));
CREATE POLICY return_items_insert ON public.return_items FOR INSERT TO authenticated WITH CHECK (return_id IN (SELECT id FROM public.returns WHERE retailer_id = (select auth.uid())));

CREATE TABLE public.ledger_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), retailer_id uuid NOT NULL REFERENCES public.profiles(id),
  order_id uuid REFERENCES public.orders(id), source_type text NOT NULL, source_id uuid NOT NULL,
  entry_type text NOT NULL CHECK (entry_type IN ('debit','credit')), reference text NOT NULL, description text NOT NULL,
  amount numeric(14,2) NOT NULL CHECK (amount > 0), balance_after numeric(14,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(source_type, source_id)
);
GRANT SELECT ON public.ledger_entries TO authenticated;
GRANT ALL ON public.ledger_entries TO service_role;
ALTER TABLE public.ledger_entries ENABLE ROW LEVEL SECURITY;
CREATE INDEX ledger_retailer_created_idx ON public.ledger_entries(retailer_id, created_at DESC);
CREATE INDEX ledger_order_idx ON public.ledger_entries(order_id);
CREATE POLICY ledger_select ON public.ledger_entries FOR SELECT TO authenticated USING (retailer_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));

CREATE TABLE public.receipt_vouchers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), voucher_number text NOT NULL UNIQUE, retailer_id uuid NOT NULL REFERENCES public.profiles(id),
  source_type text NOT NULL, source_id uuid NOT NULL, amount numeric(14,2) NOT NULL CHECK (amount > 0), method text NOT NULL DEFAULT 'cash',
  notes text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(source_type, source_id)
);
GRANT SELECT ON public.receipt_vouchers TO authenticated;
GRANT ALL ON public.receipt_vouchers TO service_role;
ALTER TABLE public.receipt_vouchers ENABLE ROW LEVEL SECURITY;
CREATE INDEX vouchers_retailer_created_idx ON public.receipt_vouchers(retailer_id, created_at DESC);
CREATE POLICY vouchers_select ON public.receipt_vouchers FOR SELECT TO authenticated USING (retailer_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));

CREATE TABLE public.support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject text NOT NULL, message text NOT NULL, is_active boolean NOT NULL DEFAULT true, admin_reply text,
  replied_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.support_tickets TO authenticated;
GRANT ALL ON public.support_tickets TO service_role;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
CREATE INDEX tickets_user_created_idx ON public.support_tickets(user_id, created_at DESC);
CREATE POLICY tickets_select ON public.support_tickets FOR SELECT TO authenticated USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY tickets_insert ON public.support_tickets FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY tickets_admin_update ON public.support_tickets FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL, body text NOT NULL, kind text NOT NULL DEFAULT 'system', is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.notifications TO authenticated;
GRANT INSERT ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE INDEX notifications_user_created_idx ON public.notifications(user_id, created_at DESC);
CREATE POLICY notifications_select ON public.notifications FOR SELECT TO authenticated USING (user_id = (select auth.uid()) OR user_id IS NULL OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY notifications_update ON public.notifications FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY notifications_admin_insert ON public.notifications FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

CREATE OR REPLACE FUNCTION public.set_ledger_balance()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE previous_balance numeric(14,2);
BEGIN
  SELECT COALESCE(balance_after, 0) INTO previous_balance FROM public.ledger_entries
  WHERE retailer_id = NEW.retailer_id ORDER BY created_at DESC, id DESC LIMIT 1;
  NEW.balance_after := COALESCE(previous_balance, 0) + CASE WHEN NEW.entry_type = 'debit' THEN NEW.amount ELSE -NEW.amount END;
  RETURN NEW;
END;
$$;
CREATE TRIGGER set_ledger_balance BEFORE INSERT ON public.ledger_entries FOR EACH ROW EXECUTE FUNCTION public.set_ledger_balance();

CREATE OR REPLACE FUNCTION public.guard_sub_order_update()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (select auth.uid()) IS NOT NULL AND NOT public.has_role((select auth.uid()), 'admin') THEN
    IF NEW.order_id <> OLD.order_id OR NEW.supplier_id <> OLD.supplier_id OR NEW.total_amount <> OLD.total_amount THEN
      RAISE EXCEPTION 'لا يمكن تعديل بيانات الطلب الأساسية';
    END IF;
    IF EXISTS (SELECT 1 FROM public.suppliers WHERE id = OLD.supplier_id AND owner_id = (select auth.uid())) THEN
      IF NEW.status NOT IN ('pending','accepted','prepared','sent') OR NEW.delivery_agent_id IS DISTINCT FROM OLD.delivery_agent_id OR NEW.cash_collected <> OLD.cash_collected THEN
        RAISE EXCEPTION 'المورد يمكنه تحديث مراحل القبول والتجهيز والإرسال فقط';
      END IF;
    ELSIF OLD.delivery_agent_id = (select auth.uid()) THEN
      IF NEW.status <> 'delivered' OR OLD.status <> 'out_for_delivery' OR NEW.cash_collected < OLD.cash_collected THEN
        RAISE EXCEPTION 'يمكن للموزع تأكيد التسليم والتحصيل للطلب المسند إليه فقط';
      END IF;
    ELSE
      RAISE EXCEPTION 'غير مصرح بتحديث هذا الطلب';
    END IF;
  END IF;
  IF NEW.status = 'delivered' AND OLD.status <> 'delivered' THEN NEW.delivered_at := now(); END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER guard_sub_order BEFORE UPDATE ON public.sub_orders FOR EACH ROW EXECUTE FUNCTION public.guard_sub_order_update();

CREATE OR REPLACE FUNCTION public.post_delivery_to_ledger()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_retailer uuid; v_order_no text; v_limit numeric(14,2); v_balance numeric(14,2);
BEGIN
  IF NEW.status = 'delivered' AND OLD.status <> 'delivered' THEN
    SELECT o.retailer_id, o.order_number, p.credit_limit INTO v_retailer, v_order_no, v_limit
    FROM public.orders o JOIN public.profiles p ON p.id = o.retailer_id WHERE o.id = NEW.order_id;
    SELECT COALESCE(balance_after,0) INTO v_balance FROM public.ledger_entries WHERE retailer_id = v_retailer ORDER BY created_at DESC, id DESC LIMIT 1;
    IF v_balance + NEW.total_amount > v_limit THEN
      SELECT COALESCE(SUM(total_amount - cash_collected),0) INTO v_balance FROM public.sub_orders so JOIN public.orders o ON o.id = so.order_id
      WHERE o.retailer_id = v_retailer AND so.status = 'delivered';
      IF v_balance + NEW.total_amount > v_limit AND v_limit > 0 THEN RAISE EXCEPTION 'قيمة التسليم تتجاوز حد الائتمان المعتمد للعميل'; END IF;
    END IF;
    INSERT INTO public.ledger_entries (retailer_id, order_id, source_type, source_id, entry_type, reference, description, amount)
    VALUES (v_retailer, NEW.order_id, 'delivery', NEW.id, 'debit', v_order_no, 'قيمة توريد الطلب بعد التسليم', NEW.total_amount)
    ON CONFLICT (source_type, source_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_10_delivery AFTER UPDATE OF status ON public.sub_orders FOR EACH ROW EXECUTE FUNCTION public.post_delivery_to_ledger();

CREATE OR REPLACE FUNCTION public.post_collection_to_ledger()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_retailer uuid; v_order_no text; v_voucher uuid; v_number text; v_amount numeric(14,2);
BEGIN
  IF NEW.cash_collected > OLD.cash_collected THEN
    IF NEW.status <> 'delivered' THEN RAISE EXCEPTION 'يجب تسليم الطلب قبل تسجيل التحصيل'; END IF;
    v_amount := NEW.cash_collected - OLD.cash_collected;
    SELECT retailer_id, order_number INTO v_retailer, v_order_no FROM public.orders WHERE id = NEW.order_id;
    v_number := 'RC-' || upper(substr(gen_random_uuid()::text, 1, 8));
    INSERT INTO public.receipt_vouchers (id, voucher_number, retailer_id, source_type, source_id, amount, notes)
    VALUES (gen_random_uuid(), v_number, v_retailer, 'collection', NEW.id, v_amount, 'تحصيل نقدي عند تسليم الطلب ' || v_order_no) RETURNING id INTO v_voucher;
    INSERT INTO public.ledger_entries (retailer_id, order_id, source_type, source_id, entry_type, reference, description, amount)
    VALUES (v_retailer, NEW.order_id, 'receipt', v_voucher, 'credit', v_number, 'سند قبض تحصيل نقدي', v_amount);
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_20_collection AFTER UPDATE OF cash_collected ON public.sub_orders FOR EACH ROW EXECUTE FUNCTION public.post_collection_to_ledger();

CREATE OR REPLACE FUNCTION public.post_approved_return()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_voucher uuid; v_number text;
BEGIN
  IF NEW.status = 'approved' AND OLD.status <> 'approved' AND NEW.total_amount > 0 THEN
    v_number := 'RT-' || upper(substr(gen_random_uuid()::text, 1, 8));
    INSERT INTO public.receipt_vouchers (id, voucher_number, retailer_id, source_type, source_id, amount, method, notes)
    VALUES (gen_random_uuid(), v_number, NEW.retailer_id, 'return', NEW.id, NEW.total_amount, 'credit', 'اعتماد مرتجع ' || NEW.return_number) RETURNING id INTO v_voucher;
    INSERT INTO public.ledger_entries (retailer_id, order_id, source_type, source_id, entry_type, reference, description, amount)
    VALUES (NEW.retailer_id, NEW.order_id, 'receipt', v_voucher, 'credit', v_number, 'قيمة مرتجع معتمد', NEW.total_amount);
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER approved_return AFTER UPDATE OF status ON public.returns FOR EACH ROW EXECUTE FUNCTION public.post_approved_return();

CREATE OR REPLACE FUNCTION public.create_marketplace_order(p_address_id uuid, p_payment_method text, p_items jsonb, p_notes text DEFAULT '')
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_retailer uuid := (select auth.uid()); v_order_id uuid := gen_random_uuid(); v_sub_order_id uuid;
  v_supplier_id uuid; v_total numeric(14,2) := 0; v_subtotal numeric(14,2); v_item jsonb;
  v_product record; v_balance numeric(14,2); v_limit numeric(14,2); v_order_number text;
BEGIN
  IF v_retailer IS NULL THEN RAISE EXCEPTION 'يلزم تسجيل الدخول'; END IF;
  IF p_payment_method NOT IN ('cash','credit') THEN RAISE EXCEPTION 'طريقة دفع غير صحيحة'; END IF;
  IF jsonb_array_length(p_items) = 0 THEN RAISE EXCEPTION 'العربة فارغة'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.shipping_addresses WHERE id = p_address_id AND retailer_id = v_retailer AND is_active) THEN
    RAISE EXCEPTION 'يلزم إضافة عنوان قبل إتمام الطلب'; END IF;
  FOR v_item IN SELECT jsonb_array_elements(p_items) LOOP
    SELECT * INTO v_product FROM public.products WHERE id = (v_item->>'product_id')::uuid AND is_active FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'أحد المنتجات غير متاح'; END IF;
    IF (v_item->>'quantity')::integer <= 0 OR v_product.stock < (v_item->>'quantity')::integer THEN RAISE EXCEPTION 'الكمية المطلوبة غير متوفرة'; END IF;
    v_total := v_total + v_product.price * (v_item->>'quantity')::integer;
    UPDATE public.products SET stock = stock - (v_item->>'quantity')::integer WHERE id = v_product.id;
  END LOOP;
  IF p_payment_method = 'credit' THEN
    SELECT credit_limit INTO v_limit FROM public.profiles WHERE id = v_retailer AND status = 'active';
    SELECT COALESCE(balance_after,0) INTO v_balance FROM public.ledger_entries WHERE retailer_id = v_retailer ORDER BY created_at DESC,id DESC LIMIT 1;
    IF v_limit IS NULL OR COALESCE(v_balance,0) + v_total > v_limit THEN RAISE EXCEPTION 'قيمة الطلب تتجاوز حد الائتمان المتاح'; END IF;
  END IF;
  v_order_number := 'JM-' || to_char(now(),'YYYYMMDD') || '-' || upper(substr(v_order_id::text,1,6));
  INSERT INTO public.orders (id, order_number, retailer_id, address_id, payment_method, notes, total_amount)
  VALUES (v_order_id, v_order_number, v_retailer, p_address_id, p_payment_method, COALESCE(p_notes,''), v_total);
  FOR v_supplier_id IN WITH input AS (SELECT jsonb_array_elements(p_items) AS item)
    SELECT DISTINCT p.supplier_id FROM input JOIN public.products p ON p.id = (input.item->>'product_id')::uuid LOOP
    SELECT SUM(p.price * (input.item->>'quantity')::integer) INTO v_subtotal FROM (SELECT jsonb_array_elements(p_items) AS item) input
      JOIN public.products p ON p.id = (input.item->>'product_id')::uuid WHERE p.supplier_id = v_supplier_id;
    INSERT INTO public.sub_orders (order_id, supplier_id, total_amount) VALUES (v_order_id, v_supplier_id, v_subtotal) RETURNING id INTO v_sub_order_id;
    FOR v_item IN SELECT jsonb_array_elements(p_items) LOOP
      SELECT * INTO v_product FROM public.products WHERE id = (v_item->>'product_id')::uuid;
      IF v_product.supplier_id = v_supplier_id THEN
        INSERT INTO public.order_items (sub_order_id, product_id, product_name, unit, unit_price, quantity)
        VALUES (v_sub_order_id, v_product.id, v_product.name, v_product.unit, v_product.price, (v_item->>'quantity')::integer);
      END IF;
    END LOOP;
  END LOOP;
  INSERT INTO public.notifications (user_id, title, body, kind) VALUES (v_retailer, 'تم استلام طلبك', 'الطلب ' || v_order_number || ' بانتظار قبول الموردين.', 'order');
  RETURN v_order_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.create_marketplace_order(uuid,text,jsonb,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_marketplace_order(uuid,text,jsonb,text) TO authenticated, service_role;

INSERT INTO public.categories (id,name,icon) VALUES
('20000000-0000-0000-0000-000000000001','أرز وحبوب','Wheat'),
('20000000-0000-0000-0000-000000000002','زيوت وسمن','Droplets'),
('20000000-0000-0000-0000-000000000003','ألبان وأجبان','Milk'),
('20000000-0000-0000-0000-000000000004','شاي وقهوة','Coffee'),
('20000000-0000-0000-0000-000000000005','معلبات','PackageOpen'),
('20000000-0000-0000-0000-000000000006','منظفات','Sparkles');
INSERT INTO public.brands (id,name) VALUES
('30000000-0000-0000-0000-000000000001','الخير'),('30000000-0000-0000-0000-000000000002','الصفوة'),
('30000000-0000-0000-0000-000000000003','المروج'),('30000000-0000-0000-0000-000000000004','اليمني'),
('30000000-0000-0000-0000-000000000005','النخبة'),('30000000-0000-0000-0000-000000000006','بلدي');
INSERT INTO public.suppliers (id,name,description,governorate,phone,rating) VALUES
('40000000-0000-0000-0000-000000000001','شركة الخير للتموين الغذائي','توريد الأرز والحبوب والمواد الأساسية للمتاجر بجودة موثوقة.','صنعاء','777100100',4.9),
('40000000-0000-0000-0000-000000000002','مصنع الصفوة للزيوت','زيوت نباتية وسمن بعبوات جملة وأسعار تنافسية.','عدن','777200200',4.8),
('40000000-0000-0000-0000-000000000003','مزارع المروج للألبان','منتجات ألبان طازجة من مزارعنا إلى متجرك.','تعز','777300300',4.7),
('40000000-0000-0000-0000-000000000004','بيت البن اليمني','قهوة وشاي مختار بعناية من أفضل المحاصيل.','صنعاء','777400400',4.9);
INSERT INTO public.products (id,supplier_id,category_id,brand_id,name,description,unit,pack_size,price,original_price,stock,image_key,featured,created_at) VALUES
('50000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000001','أرز بسمتي فاخر','حبة طويلة، عبوة اقتصادية للمتاجر.','كيس','10 كجم',18500,19500,42,'rice',true,now()-interval '1 day'),
('50000000-0000-0000-0000-000000000002','40000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000001','أرز مزة هندي','جودة ثابتة وسعر مناسب للطلبات الكبيرة.','كيس','5 كجم',9200,NULL,65,'rice',false,now()-interval '2 days'),
('50000000-0000-0000-0000-000000000003','40000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000006','برغل بلدي ناعم','منتج محلي مختار ومعبأ بعناية.','كرتون','12 × 1 كجم',10800,11400,28,'rice',true,now()-interval '3 days'),
('50000000-0000-0000-0000-000000000004','40000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000005','30000000-0000-0000-0000-000000000006','عدس أحمر مجروش','سهل التخزين ومناسب للمطاعم والمتاجر.','كيس','25 كجم',22500,NULL,20,'rice',false,now()-interval '8 days'),
('50000000-0000-0000-0000-000000000005','40000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000002','30000000-0000-0000-0000-000000000002','زيت دوار الشمس','نقي 100% بعبوة عائلية اقتصادية.','كرتون','4 × 3 لتر',17400,18200,55,'oil',true,now()-interval '1 day'),
('50000000-0000-0000-0000-000000000006','40000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000002','30000000-0000-0000-0000-000000000002','زيت ذرة خفيف','مثالي للقلي والطبخ اليومي.','كرتون','6 × 1.5 لتر',15800,NULL,31,'oil',false,now()-interval '4 days'),
('50000000-0000-0000-0000-000000000007','40000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000002','30000000-0000-0000-0000-000000000005','سمن نباتي النخبة','قوام ثابت للاستخدام التجاري والمنزلي.','كرتون','12 × 1 كجم',19800,21000,18,'oil',true,now()-interval '6 days'),
('50000000-0000-0000-0000-000000000008','40000000-0000-0000-0000-000000000003','20000000-0000-0000-0000-000000000003','30000000-0000-0000-0000-000000000003','حليب كامل الدسم','حليب طازج مبستر بجودة المزرعة.','كرتون','12 × 1 لتر',14400,NULL,47,'dairy',true,now()-interval '12 hours'),
('50000000-0000-0000-0000-000000000009','40000000-0000-0000-0000-000000000003','20000000-0000-0000-0000-000000000003','30000000-0000-0000-0000-000000000003','جبنة بيضاء مثلثات','طعم كريمي وتغليف محكم.','كرتون','24 × 120 جم',13200,13900,35,'dairy',true,now()-interval '2 days'),
('50000000-0000-0000-0000-000000000010','40000000-0000-0000-0000-000000000003','20000000-0000-0000-0000-000000000003','30000000-0000-0000-0000-000000000006','لبن زبادي بلدي','بدون إضافات صناعية وإنتاج يومي.','كرتون','24 × 170 جم',7800,NULL,52,'dairy',false,now()-interval '3 days'),
('50000000-0000-0000-0000-000000000011','40000000-0000-0000-0000-000000000004','20000000-0000-0000-0000-000000000004','30000000-0000-0000-0000-000000000004','بن يمني حرازي','تحميص وسط ونكهة أصيلة.','كرتون','20 × 250 جم',32000,34000,16,'coffee',true,now()-interval '5 hours'),
('50000000-0000-0000-0000-000000000012','40000000-0000-0000-0000-000000000004','20000000-0000-0000-0000-000000000004','30000000-0000-0000-0000-000000000005','شاي أوراق فاخر','أوراق منتقاة بنكهة غنية.','كرتون','24 × 200 جم',16800,NULL,40,'coffee',false,now()-interval '2 days'),
('50000000-0000-0000-0000-000000000013','40000000-0000-0000-0000-000000000004','20000000-0000-0000-0000-000000000004','30000000-0000-0000-0000-000000000005','قهوة عربية بالهيل','خلطة جاهزة بطحن متوسط.','كرتون','20 × 250 جم',26500,27900,24,'coffee',true,now()-interval '4 days'),
('50000000-0000-0000-0000-000000000014','40000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000005','30000000-0000-0000-0000-000000000006','فول معلب جاهز','وجبة سريعة بحبة كاملة.','كرتون','24 × 400 جم',11200,NULL,60,'rice',false,now()-interval '7 days'),
('50000000-0000-0000-0000-000000000015','40000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000005','30000000-0000-0000-0000-000000000002','تونة قطع بالزيت','قطع ثابتة وسهلة العرض.','كرتون','48 × 185 جم',28800,30000,22,'oil',true,now()-interval '5 days'),
('50000000-0000-0000-0000-000000000016','40000000-0000-0000-0000-000000000003','20000000-0000-0000-0000-000000000003','30000000-0000-0000-0000-000000000003','حليب بودرة كامل الدسم','مناسب للشاي والحلويات والاستخدام التجاري.','كرتون','12 × 900 جم',24600,NULL,29,'dairy',false,now()-interval '9 days');
INSERT INTO public.notifications (id,user_id,title,body,kind) VALUES
('60000000-0000-0000-0000-000000000001',NULL,'عروض الجملة الأسبوعية','خصومات جديدة على الأرز والزيوت والبن اليمني لفترة محدودة.','offer');
