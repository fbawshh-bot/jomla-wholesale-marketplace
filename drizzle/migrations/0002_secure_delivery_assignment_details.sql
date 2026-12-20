CREATE OR REPLACE FUNCTION public.get_delivery_assignments()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role((select auth.uid()), 'delivery') AND NOT public.has_role((select auth.uid()), 'admin') THEN RAISE EXCEPTION 'غير مصرح'; END IF;
  RETURN (SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id',so.id,'order_id',so.order_id,'supplier_id',so.supplier_id,'delivery_agent_id',so.delivery_agent_id,
    'status',so.status,'total_amount',so.total_amount,'cash_collected',so.cash_collected,'delivered_at',so.delivered_at,'created_at',so.created_at,
    'suppliers',jsonb_build_object('name',s.name),
    'orders',jsonb_build_object('id',o.id,'order_number',o.order_number,'retailer_id',o.retailer_id,'address_id',o.address_id,'payment_method',o.payment_method,'notes',o.notes,'total_amount',o.total_amount,'created_at',o.created_at,
      'profiles',jsonb_build_object('full_name',p.full_name,'phone',p.phone),
      'shipping_addresses',jsonb_build_object('branch_name',a.branch_name,'governorate',a.governorate,'city',a.city,'detailed_address',a.detailed_address)),
    'order_items',(SELECT COALESCE(jsonb_agg(jsonb_build_object('id',oi.id,'sub_order_id',oi.sub_order_id,'product_id',oi.product_id,'product_name',oi.product_name,'unit',oi.unit,'unit_price',oi.unit_price,'quantity',oi.quantity)),'[]'::jsonb) FROM public.order_items oi WHERE oi.sub_order_id = so.id)
  ) ORDER BY so.created_at DESC),'[]'::jsonb)
  FROM public.sub_orders so JOIN public.orders o ON o.id=so.order_id JOIN public.profiles p ON p.id=o.retailer_id JOIN public.shipping_addresses a ON a.id=o.address_id JOIN public.suppliers s ON s.id=so.supplier_id
  WHERE so.delivery_agent_id=(select auth.uid()));
END;
$$;
REVOKE EXECUTE ON FUNCTION public.get_delivery_assignments() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_delivery_assignments() TO authenticated, service_role;
