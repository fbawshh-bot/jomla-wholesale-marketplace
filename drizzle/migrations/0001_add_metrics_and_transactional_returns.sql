ALTER TABLE public.profiles ADD COLUMN contact_email text;

CREATE OR REPLACE FUNCTION public.get_admin_metrics()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE result jsonb;
BEGIN
  IF NOT public.has_role((select auth.uid()), 'admin') THEN RAISE EXCEPTION 'غير مصرح'; END IF;
  SELECT jsonb_build_object(
    'sales', (SELECT COALESCE(SUM(total_amount),0) FROM public.sub_orders WHERE status = 'delivered'),
    'collections', (SELECT COALESCE(SUM(amount),0) FROM public.receipt_vouchers WHERE source_type = 'collection'),
    'receivables', (SELECT COALESCE(SUM(balance_after),0) FROM (SELECT DISTINCT ON (retailer_id) balance_after FROM public.ledger_entries ORDER BY retailer_id, created_at DESC, id DESC) balances WHERE balance_after > 0),
    'pending_accounts', (SELECT COUNT(*) FROM public.profiles WHERE status = 'pending'),
    'active_orders', (SELECT COUNT(*) FROM public.sub_orders WHERE status NOT IN ('delivered','cancelled')),
    'delivered_orders', (SELECT COUNT(*) FROM public.sub_orders WHERE status = 'delivered'),
    'chart', (SELECT COALESCE(jsonb_agg(jsonb_build_object('day', day_label, 'sales', day_sales) ORDER BY day_key),'[]'::jsonb) FROM (SELECT TO_CHAR(day_key, 'DD Mon') AS day_label, day_key, COALESCE(SUM(so.total_amount),0) AS day_sales FROM generate_series(CURRENT_DATE - 6, CURRENT_DATE, INTERVAL '1 day') day_key LEFT JOIN public.sub_orders so ON so.delivered_at::date = day_key::date AND so.status = 'delivered' GROUP BY day_key) daily)
  ) INTO result;
  RETURN result;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.get_admin_metrics() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_admin_metrics() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.create_return_request(p_order_id uuid, p_reason text, p_items jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_retailer uuid := (select auth.uid()); v_return_id uuid := gen_random_uuid(); v_item jsonb;
  v_order_item record; v_total numeric(14,2) := 0; v_number text;
BEGIN
  IF v_retailer IS NULL THEN RAISE EXCEPTION 'يلزم تسجيل الدخول'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.orders WHERE id = p_order_id AND retailer_id = v_retailer) THEN RAISE EXCEPTION 'الطلب غير موجود'; END IF;
  IF p_reason IS NULL OR length(trim(p_reason)) < 3 THEN RAISE EXCEPTION 'سبب الإرجاع مطلوب'; END IF;
  IF jsonb_array_length(p_items) = 0 THEN RAISE EXCEPTION 'اختر صنفاً واحداً على الأقل'; END IF;
  FOR v_item IN SELECT jsonb_array_elements(p_items) LOOP
    SELECT oi.* INTO v_order_item FROM public.order_items oi JOIN public.sub_orders so ON so.id = oi.sub_order_id
    WHERE oi.id = (v_item->>'order_item_id')::uuid AND so.order_id = p_order_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'أحد الأصناف لا يتبع هذا الطلب'; END IF;
    IF (v_item->>'quantity')::integer <= 0 OR (v_item->>'quantity')::integer > v_order_item.quantity THEN RAISE EXCEPTION 'كمية الإرجاع غير صحيحة'; END IF;
    v_total := v_total + v_order_item.unit_price * (v_item->>'quantity')::integer;
  END LOOP;
  v_number := 'RT-' || to_char(now(),'YYYYMMDD') || '-' || upper(substr(v_return_id::text,1,6));
  INSERT INTO public.returns (id,return_number,order_id,retailer_id,reason,total_amount) VALUES (v_return_id,v_number,p_order_id,v_retailer,trim(p_reason),v_total);
  FOR v_item IN SELECT jsonb_array_elements(p_items) LOOP
    SELECT oi.* INTO v_order_item FROM public.order_items oi WHERE oi.id = (v_item->>'order_item_id')::uuid;
    INSERT INTO public.return_items (return_id,order_item_id,quantity,amount) VALUES (v_return_id,v_order_item.id,(v_item->>'quantity')::integer,v_order_item.unit_price * (v_item->>'quantity')::integer);
  END LOOP;
  INSERT INTO public.notifications (user_id,title,body,kind) VALUES (v_retailer,'تم استلام طلب المرتجع','المرتجع ' || v_number || ' بانتظار مراجعة الإدارة.','return');
  RETURN v_return_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.create_return_request(uuid,text,jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_return_request(uuid,text,jsonb) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.notify_order_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_retailer uuid; v_order_no text; v_supplier text;
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    SELECT o.retailer_id,o.order_number,s.name INTO v_retailer,v_order_no,v_supplier FROM public.orders o JOIN public.suppliers s ON s.id = NEW.supplier_id WHERE o.id = NEW.order_id;
    INSERT INTO public.notifications (user_id,title,body,kind) VALUES (v_retailer,'تحديث حالة الطلب','الطلب ' || v_order_no || ' لدى ' || v_supplier || ': ' || CASE NEW.status WHEN 'accepted' THEN 'قبل المورد الطلب' WHEN 'prepared' THEN 'تم التجهيز لدى المورد' WHEN 'sent' THEN 'أُرسلت إلى جملة مارت' WHEN 'received_hub' THEN 'استلمت جملة مارت الشحنة' WHEN 'out_for_delivery' THEN 'مع موزع جملة مارت للتوصيل' WHEN 'delivered' THEN 'تم التسليم للعميل' WHEN 'cancelled' THEN 'ملغي' ELSE 'بانتظار قبول المورد' END,'order');
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER notify_order_status AFTER UPDATE OF status ON public.sub_orders FOR EACH ROW EXECUTE FUNCTION public.notify_order_status();

CREATE OR REPLACE FUNCTION public.notify_return_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN INSERT INTO public.notifications (user_id,title,body,kind) VALUES (NEW.retailer_id,'تحديث المرتجع','حالة المرتجع ' || NEW.return_number || ' تغيرت إلى ' || NEW.status || '.','return'); END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER notify_return_status AFTER UPDATE OF status ON public.returns FOR EACH ROW EXECUTE FUNCTION public.notify_return_status();

CREATE OR REPLACE FUNCTION public.notify_receipt()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.notifications (user_id,title,body,kind) VALUES (NEW.retailer_id,'صدر سند قبض','تم إصدار السند ' || NEW.voucher_number || ' بقيمة ' || NEW.amount || ' ر.ي.','receipt'); RETURN NEW;
END;
$$;
CREATE TRIGGER notify_receipt AFTER INSERT ON public.receipt_vouchers FOR EACH ROW EXECUTE FUNCTION public.notify_receipt();

CREATE OR REPLACE FUNCTION public.notify_ticket_reply()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.admin_reply IS DISTINCT FROM OLD.admin_reply AND NEW.admin_reply IS NOT NULL THEN INSERT INTO public.notifications (user_id,title,body,kind) VALUES (NEW.user_id,'رد جديد على رسالتك','أضاف فريق جملة مارت رداً على: ' || NEW.subject,'support'); END IF; RETURN NEW;
END;
$$;
CREATE TRIGGER notify_ticket_reply AFTER UPDATE OF admin_reply ON public.support_tickets FOR EACH ROW EXECUTE FUNCTION public.notify_ticket_reply();
