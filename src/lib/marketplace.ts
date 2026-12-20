import riceImage from "@/assets/rice-grains.jpg.asset.json";
import oilImage from "@/assets/cooking-oil.jpg.asset.json";
import dairyImage from "@/assets/dairy.jpg.asset.json";
import coffeeImage from "@/assets/tea-coffee.jpg.asset.json";

export type Role = "admin" | "retailer" | "supplier" | "family_producer" | "delivery";
export type AccountStatus = "pending" | "active" | "rejected";

export interface Profile {
  id: string;
  full_name: string;
  phone: string;
  status: AccountStatus;
  governorate: string;
  city: string;
  district: string;
  street: string;
  business_activity: string;
  credit_limit: number;
  contact_email: string | null;
  created_at: string;
}

export interface Supplier {
  id: string;
  owner_id: string | null;
  name: string;
  description: string;
  governorate: string;
  phone: string;
  rating: number;
  is_active: boolean;
}

export interface Category { id: string; name: string; icon: string; is_active: boolean }
export interface Brand { id: string; name: string; is_active: boolean }

export interface Product {
  id: string;
  supplier_id: string;
  category_id: string;
  brand_id: string;
  name: string;
  description: string;
  unit: string;
  pack_size: string;
  price: number;
  original_price: number | null;
  stock: number;
  image_key: string;
  featured: boolean;
  is_active: boolean;
  created_at: string;
  suppliers?: { name: string } | { name: string }[] | null;
  categories?: { name: string } | { name: string }[] | null;
  brands?: { name: string } | { name: string }[] | null;
}

export interface ShippingAddress {
  id: string;
  retailer_id: string;
  branch_name: string;
  recipient_name: string;
  phone: string;
  country: string;
  governorate: string;
  city: string;
  district: string;
  detailed_address: string;
  latitude: number | null;
  longitude: number | null;
  is_default: boolean;
  is_active: boolean;
  created_at: string;
}

export interface Order {
  id: string;
  order_number: string;
  retailer_id: string;
  address_id: string;
  payment_method: "cash" | "credit";
  notes: string;
  total_amount: number;
  created_at: string;
  profiles?: { full_name: string; phone: string } | null;
  shipping_addresses?: Pick<ShippingAddress, "branch_name" | "governorate" | "city" | "detailed_address"> | null;
  sub_orders?: SubOrder[];
}

export interface SubOrder {
  id: string;
  order_id: string;
  supplier_id: string;
  delivery_agent_id: string | null;
  status: string;
  total_amount: number;
  cash_collected: number;
  delivered_at: string | null;
  created_at: string;
  suppliers?: { name: string } | null;
  orders?: Order | null;
  order_items?: OrderItem[];
}

export interface OrderItem {
  id: string;
  sub_order_id: string;
  product_id: string | null;
  product_name: string;
  unit: string;
  unit_price: number;
  quantity: number;
}

export interface ReturnRequest {
  id: string;
  return_number: string;
  order_id: string;
  retailer_id: string;
  status: string;
  reason: string;
  total_amount: number;
  created_at: string;
  orders?: { order_number: string } | null;
  profiles?: { full_name: string } | null;
  return_items?: { id: string; quantity: number; amount: number; order_items?: { product_name: string } | null }[];
}

export interface LedgerEntry {
  id: string;
  retailer_id: string;
  order_id: string | null;
  source_type: string;
  source_id: string;
  entry_type: "debit" | "credit";
  reference: string;
  description: string;
  amount: number;
  balance_after: number;
  created_at: string;
}

export interface Voucher {
  id: string;
  voucher_number: string;
  retailer_id: string;
  source_type: string;
  source_id: string;
  amount: number;
  method: string;
  notes: string;
  created_at: string;
  profiles?: { full_name: string; phone: string } | null;
}

export interface SupportTicket {
  id: string;
  user_id: string;
  subject: string;
  message: string;
  is_active: boolean;
  admin_reply: string | null;
  replied_at: string | null;
  created_at: string;
  profiles?: { full_name: string; phone: string } | null;
}

export interface AppNotification {
  id: string;
  user_id: string | null;
  title: string;
  body: string;
  kind: string;
  is_read: boolean;
  created_at: string;
}

export const productImages: Record<string, string> = {
  rice: riceImage.url,
  oil: oilImage.url,
  dairy: dairyImage.url,
  coffee: coffeeImage.url,
};

export const roleLabels: Record<Role, string> = {
  admin: "مدير النظام",
  retailer: "عميل / متجر",
  supplier: "مورد / مصنع",
  family_producer: "أسر منتجة",
  delivery: "مندوب توزيع",
};

export const orderStatuses = [
  { value: "pending", label: "بانتظار قبول المورد", short: "قبول المورد" },
  { value: "accepted", label: "قبل المورد الطلب", short: "قبول المورد" },
  { value: "prepared", label: "تم التجهيز لدى المورد", short: "التجهيز" },
  { value: "sent", label: "أُرسلت إلى جملة مارت", short: "الإرسال" },
  { value: "received_hub", label: "استلمت جملة مارت الشحنة", short: "المخزن" },
  { value: "out_for_delivery", label: "مع موزع جملة مارت للتوصيل", short: "التوصيل" },
  { value: "delivered", label: "تم التسليم للعميل", short: "التسليم" },
  { value: "cancelled", label: "ملغي", short: "ملغي" },
];

export const returnStatuses = [
  { value: "pending", label: "بانتظار القبول" }, { value: "accepted", label: "مقبول" },
  { value: "prepared", label: "تم التجهيز" }, { value: "preparing", label: "قيد التجهيز" },
  { value: "shipped", label: "مشحون" }, { value: "received", label: "مستلم بالمخزن" },
  { value: "delivered", label: "مسلم للعميل" }, { value: "approved", label: "معتمد" },
  { value: "rejected", label: "مرفوض" }, { value: "cancelled", label: "ملغي" },
];

export const governorates = ["صنعاء", "عدن", "تعز", "حضرموت", "إب", "الحديدة", "ذمار", "لحج", "أبين", "المكلا"];

export function relationName(value: { name: string } | { name: string }[] | null | undefined) {
  if (Array.isArray(value)) return value[0]?.name ?? "";
  return value?.name ?? "";
}

export function money(value: number) {
  return `${new Intl.NumberFormat("ar-YE", { maximumFractionDigits: 0 }).format(value)} ر.ي`;
}

export function formatDate(value: string, withTime = false) {
  return new Intl.DateTimeFormat("ar-YE", { dateStyle: "medium", ...(withTime ? { timeStyle: "short" } : {}) }).format(new Date(value));
}

export function statusLabel(status: string) {
  return orderStatuses.find((item) => item.value === status)?.label ?? returnStatuses.find((item) => item.value === status)?.label ?? status;
}

export function statusTone(status: string) {
  if (["delivered", "approved", "active", "received", "received_hub"].includes(status)) return "success";
  if (["cancelled", "rejected"].includes(status)) return "destructive";
  if (["pending", "preparing"].includes(status)) return "warning";
  return "info";
}

export function phoneEmail(phone: string) {
  const normalized = phone.replace(/\D/g, "");
  return `${normalized}@phone.jomlamart.local`;
}
