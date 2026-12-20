import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { AppNotification, Brand, Category, LedgerEntry, Order, Product, Profile, ReturnRequest, ShippingAddress, SubOrder, Supplier, SupportTicket, Voucher } from "@/lib/marketplace";

export interface CatalogFilters {
  q?: string | undefined; category?: string | undefined; supplier?: string | undefined; brand?: string | undefined;
  min?: string | undefined; max?: string | undefined; sort?: string | undefined; page?: number | undefined; pageSize?: number | undefined;
  offers?: boolean | undefined; recent?: boolean | undefined; featured?: boolean | undefined;
}

export function catalogQuery(filters: CatalogFilters) {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = filters.pageSize ?? 8;
  return queryOptions({
    queryKey: ["catalog", filters, page, pageSize],
    queryFn: async () => {
      let query = supabase.from("products").select("*, suppliers(name), categories(name), brands(name)", { count: "exact" }).eq("is_active", true);
      if (filters.q) query = query.ilike("name", `%${filters.q}%`);
      if (filters.category) query = query.eq("category_id", filters.category);
      if (filters.supplier) query = query.eq("supplier_id", filters.supplier);
      if (filters.brand) query = query.eq("brand_id", filters.brand);
      if (filters.min) query = query.gte("price", Number(filters.min));
      if (filters.max) query = query.lte("price", Number(filters.max));
      if (filters.offers) query = query.not("original_price", "is", null);
      if (filters.featured) query = query.eq("featured", true);
      if (filters.recent) query = query.gte("created_at", new Date(Date.now() - 14 * 86400000).toISOString());
      const sort = filters.sort ?? "newest";
      query = query.order(sort === "price_asc" || sort === "price_desc" ? "price" : "created_at", { ascending: sort === "price_asc" });
      const { data, error, count } = await query.range((page - 1) * pageSize, page * pageSize - 1);
      if (error) throw error;
      return { items: data as unknown as Product[], count: count ?? 0 };
    },
  });
}

export function catalogMetaQuery() {
  return queryOptions({ queryKey: ["catalog-meta"], queryFn: async () => {
    const [categories, brands, suppliers] = await Promise.all([
      supabase.from("categories").select("*").eq("is_active", true).order("name"),
      supabase.from("brands").select("*").eq("is_active", true).order("name"),
      supabase.from("suppliers").select("*").eq("is_active", true).order("name"),
    ]);
    if (categories.error || brands.error || suppliers.error) throw categories.error ?? brands.error ?? suppliers.error;
    return { categories: categories.data as Category[], brands: brands.data as Brand[], suppliers: suppliers.data as Supplier[] };
  } });
}

export function adminTaxonomyQuery() {
  return queryOptions({ queryKey: ["admin-taxonomy"], queryFn: async () => {
    const [categories, brands] = await Promise.all([supabase.from("categories").select("*").order("name"), supabase.from("brands").select("*").order("name")]);
    if (categories.error || brands.error) throw categories.error ?? brands.error;
    return { categories: categories.data as Category[], brands: brands.data as Brand[] };
  } });
}

export function addressesQuery(userId: string) {
  return queryOptions({ queryKey: ["addresses", userId], queryFn: async () => {
    const { data, error } = await supabase.from("shipping_addresses").select("*").eq("retailer_id", userId).order("is_default", { ascending: false }).order("created_at", { ascending: false });
    if (error) throw error; return data as ShippingAddress[];
  } });
}

const orderSelection = "*, shipping_addresses(branch_name,governorate,city,detailed_address), sub_orders(*, suppliers(name), order_items(*))";

export function retailerOrdersQuery(userId: string) {
  return queryOptions({ queryKey: ["orders", "retailer", userId], queryFn: async () => {
    const { data, error } = await supabase.from("orders").select(orderSelection).eq("retailer_id", userId).order("created_at", { ascending: false });
    if (error) throw error; return data as unknown as Order[];
  } });
}

export function adminOrdersQuery() {
  return queryOptions({ queryKey: ["orders", "admin"], queryFn: async () => {
    const { data, error } = await supabase.from("orders").select(`*, profiles(full_name,phone), ${orderSelection.slice(2)}`).order("created_at", { ascending: false });
    if (error) throw error; return data as unknown as Order[];
  } });
}

export function deliveryOrdersQuery(userId: string) {
  return queryOptions({ queryKey: ["orders", "delivery", userId], queryFn: async () => {
    const { data, error } = await supabase.rpc("get_delivery_assignments");
    if (error) throw error; return data as unknown as SubOrder[];
  } });
}

export function returnsQuery(userId?: string) {
  return queryOptions({ queryKey: ["returns", userId ?? "admin"], queryFn: async () => {
    let query = supabase.from("returns").select("*, orders(order_number), profiles(full_name), return_items(*, order_items(product_name))").order("created_at", { ascending: false });
    if (userId) query = query.eq("retailer_id", userId);
    const { data, error } = await query; if (error) throw error; return data as unknown as ReturnRequest[];
  } });
}

export function ledgerQuery(userId: string) {
  return queryOptions({ queryKey: ["ledger", userId], queryFn: async () => {
    const { data, error } = await supabase.from("ledger_entries").select("*").eq("retailer_id", userId).order("created_at", { ascending: true }).order("id");
    if (error) throw error; return data as LedgerEntry[];
  } });
}

export function vouchersQuery(userId?: string) {
  return queryOptions({ queryKey: ["vouchers", userId ?? "admin"], queryFn: async () => {
    let query = supabase.from("receipt_vouchers").select("*, profiles(full_name,phone)").order("created_at", { ascending: false });
    if (userId) query = query.eq("retailer_id", userId);
    const { data, error } = await query; if (error) throw error; return data as unknown as Voucher[];
  } });
}

export function ticketsQuery(userId?: string) {
  return queryOptions({ queryKey: ["tickets", userId ?? "admin"], queryFn: async () => {
    let query = supabase.from("support_tickets").select("*, profiles(full_name,phone)").order("created_at", { ascending: false });
    if (userId) query = query.eq("user_id", userId);
    const { data, error } = await query; if (error) throw error; return data as unknown as SupportTicket[];
  } });
}

export function notificationsQuery(userId: string) {
  return queryOptions({ queryKey: ["notifications", userId], queryFn: async () => {
    const { data, error } = await supabase.from("notifications").select("*").or(`user_id.eq.${userId},user_id.is.null`).order("created_at", { ascending: false });
    if (error) throw error; return data as AppNotification[];
  } });
}

export function adminUsersQuery() {
  return queryOptions({ queryKey: ["admin-users"], queryFn: async () => {
    const [profiles, roles] = await Promise.all([supabase.from("profiles").select("*").order("created_at", { ascending: false }), supabase.from("user_roles").select("user_id,role")]);
    if (profiles.error || roles.error) throw profiles.error ?? roles.error;
    return { profiles: profiles.data as Profile[], roles: roles.data as { user_id: string; role: string }[] };
  } });
}

export function adminSuppliersQuery() {
  return queryOptions({ queryKey: ["admin-suppliers"], queryFn: async () => {
    const { data, error } = await supabase.from("suppliers").select("*").order("created_at", { ascending: false });
    if (error) throw error; return data as Supplier[];
  } });
}

export function supplierAccountQuery(userId: string) {
  return queryOptions({ queryKey: ["supplier-account", userId], queryFn: async () => {
    const { data, error } = await supabase.from("suppliers").select("*").eq("owner_id", userId).limit(1).maybeSingle();
    if (error) throw error; return data as Supplier | null;
  } });
}

export function supplierProductsQuery(supplierId: string) {
  return queryOptions({ queryKey: ["supplier-products", supplierId], queryFn: async () => {
    const { data, error } = await supabase.from("products").select("*, categories(name), brands(name)").eq("supplier_id", supplierId).order("created_at", { ascending: false });
    if (error) throw error; return data as unknown as Product[];
  } });
}

export function supplierOrdersQuery(supplierId: string) {
  return queryOptions({ queryKey: ["supplier-orders", supplierId], queryFn: async () => {
    const { data, error } = await supabase.from("sub_orders").select("*, suppliers(name), order_items(*)").eq("supplier_id", supplierId).order("created_at", { ascending: false });
    if (error) throw error; return data as unknown as SubOrder[];
  } });
}

export function adminProductsQuery() {
  return queryOptions({ queryKey: ["admin-products"], queryFn: async () => {
    const { data, error } = await supabase.from("products").select("*, suppliers(name), categories(name), brands(name)").order("created_at", { ascending: false });
    if (error) throw error; return data as unknown as Product[];
  } });
}

export interface AdminMetrics { sales: number; collections: number; receivables: number; pending_accounts: number; active_orders: number; delivered_orders: number; chart: { day: string; sales: number }[] }
export function adminMetricsQuery() {
  return queryOptions({ queryKey: ["admin-metrics"], queryFn: async () => {
    const { data, error } = await supabase.rpc("get_admin_metrics"); if (error) throw error; return data as unknown as AdminMetrics;
  } });
}

export function deliveryAgentsQuery() {
  return queryOptions({ queryKey: ["delivery-agents"], queryFn: async () => {
    const { data: roles, error } = await supabase.from("user_roles").select("user_id").eq("role", "delivery");
    if (error) throw error;
    const ids = roles.map((item) => item.user_id);
    if (!ids.length) return [] as Profile[];
    const { data, error: profilesError } = await supabase.from("profiles").select("*").in("id", ids).eq("status", "active");
    if (profilesError) throw profilesError; return data as Profile[];
  } });
}
