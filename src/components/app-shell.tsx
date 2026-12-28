import { useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgePercent, Bell, BookOpenText, Boxes, ChevronLeft, ClipboardList, FileClock, FileText, Headphones, Home, LayoutDashboard, LogOut, MapPinned, Menu, MessageSquareText, PackageSearch, RotateCcw, Settings2, ShoppingBag, Sparkles, Store, Truck, UserRound, UsersRound, Warehouse, WalletCards } from "lucide-react";
import { Logo } from "@/components/brand";
import { CartDrawer } from "@/components/cart-drawer";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/hooks/use-auth";
import { useCart } from "@/hooks/use-cart";
import { notificationsQuery } from "@/lib/api";
import { roleLabels, type Role } from "@/lib/marketplace";
import { cn } from "@/lib/utils";

interface NavItem { to: string; label: string; icon: typeof Home; end?: boolean | undefined }
const retailerNav: NavItem[] = [
  { to: "/dashboard", label: "الرئيسية", icon: Home, end: true }, { to: "/products", label: "المنتجات والموردون", icon: PackageSearch },
  { to: "/offers", label: "العروض", icon: BadgePercent }, { to: "/new", label: "ما هو جديد", icon: Sparkles },
  { to: "/account", label: "حسابي", icon: UserRound }, { to: "/addresses", label: "عناوين الشحن", icon: MapPinned },
  { to: "/orders", label: "متابعة الطلبات", icon: ClipboardList }, { to: "/returns", label: "المرتجعات", icon: RotateCcw },
  { to: "/statement", label: "كشف الحساب", icon: BookOpenText }, { to: "/vouchers", label: "سندات القبض", icon: WalletCards },
  { to: "/notifications", label: "الإشعارات", icon: Bell }, { to: "/support", label: "تواصل معنا", icon: Headphones },
];
const adminNav: NavItem[] = [
  { to: "/admin", label: "نظرة عامة", icon: LayoutDashboard, end: true }, { to: "/admin/users", label: "الحسابات والائتمان", icon: UsersRound },
  { to: "/admin/suppliers", label: "إدارة الموردين", icon: Store }, { to: "/admin/catalog", label: "الكتالوج والتصنيفات", icon: Boxes },
  { to: "/admin/orders", label: "الطلبات والتوزيع", icon: ClipboardList }, { to: "/admin/warehouse", label: "مخزن جملة مارت", icon: Warehouse },
  { to: "/admin/returns", label: "اعتماد المرتجعات", icon: RotateCcw }, { to: "/admin/support", label: "ردود الدعم", icon: MessageSquareText },
];
const supplierNav: NavItem[] = [{ to: "/supplier", label: "نظرة عامة", icon: LayoutDashboard, end: true }, { to: "/supplier/products", label: "المنتجات والمخزون", icon: Boxes }, { to: "/supplier/orders", label: "الطلبات الواردة", icon: ClipboardList }, { to: "/support", label: "تواصل معنا", icon: Headphones }];
const deliveryNav: NavItem[] = [{ to: "/delivery", label: "طلبات التوصيل", icon: Truck, end: true }, { to: "/support", label: "تواصل معنا", icon: Headphones }];
const titles: Record<string, string> = { "/dashboard": "الرئيسية", "/products": "المنتجات والموردون", "/offers": "العروض", "/new": "ما هو جديد", "/account": "حسابي", "/addresses": "عناوين الشحن", "/orders": "متابعة الطلبات", "/returns": "المرتجعات", "/statement": "كشف الحساب", "/vouchers": "سندات القبض", "/notifications": "الإشعارات", "/support": "تواصل معنا", "/admin": "لوحة الإدارة", "/admin/users": "الحسابات والائتمان", "/admin/suppliers": "إدارة الموردين", "/admin/catalog": "الكتالوج", "/admin/orders": "الطلبات والتوزيع", "/admin/warehouse": "مخزن جملة مارت", "/admin/returns": "المرتجعات", "/admin/support": "الدعم", "/supplier": "بوابة المورد", "/supplier/products": "المنتجات والمخزون", "/supplier/orders": "الطلبات الواردة", "/delivery": "مهام التوصيل" };

function Navigation({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  return <nav className="space-y-1">{items.map((item) => { const Icon = item.icon; return <Link key={item.to} to={item.to} activeOptions={{ exact: item.end }} activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground" }} onClick={onNavigate} className="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground [&.active]:bg-sidebar-accent"><Icon className="size-[18px] opacity-75" /><span>{item.label}</span><ChevronLeft className="mr-auto size-3.5 opacity-0 transition-opacity group-hover:opacity-60" /></Link>; })}</nav>;
}

export function AppShell({ children }: { children: ReactNode }) {
  const { profile, role, user, signOut } = useAuth();
  const { count, setIsOpen } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation(); const navigate = useNavigate(); const queryClient = useQueryClient();
  const { data: notifications = [] } = useQuery({ ...notificationsQuery(user?.id ?? ""), enabled: Boolean(user) });
  const items = role === "admin" ? adminNav : role === "delivery" ? deliveryNav : role === "supplier" || role === "family_producer" ? supplierNav : retailerNav;
  const unread = notifications.filter((item) => !item.is_read).length;
  async function logout() { await queryClient.cancelQueries(); queryClient.clear(); await signOut(); await navigate({ to: "/login", replace: true }); }

  const sidebar = <div className="flex h-full flex-col bg-sidebar p-5"><div className="mb-6 flex items-center justify-between"><Logo inverse /><span className="rounded-full bg-sidebar-accent px-2 py-1 text-[9px] text-sidebar-accent-foreground">{role ? roleLabels[role] : ""}</span></div><div className="mb-5 rounded-2xl border border-sidebar-border bg-sidebar-accent/40 p-3"><div className="truncate text-sm font-bold text-sidebar-accent-foreground">{profile?.full_name}</div><div dir="ltr" className="mt-1 text-right text-[11px] text-sidebar-foreground">{profile?.phone}</div></div><div className="no-scrollbar flex-1 overflow-y-auto"><Navigation items={items} onNavigate={() => setMenuOpen(false)} /></div><button onClick={() => void logout()} className="mt-5 flex items-center gap-3 rounded-xl px-3 py-3 text-xs text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"><LogOut className="size-4" />تسجيل الخروج</button></div>;

  return <div dir="rtl" className="min-h-screen"><aside className="fixed inset-y-0 right-0 z-40 hidden w-72 lg:block">{sidebar}</aside><div className="min-h-screen lg:pr-72">
    <header className="no-print sticky top-0 z-30 border-b bg-background/90 backdrop-blur-xl"><div className="mx-auto grid h-[72px] max-w-[1500px] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 sm:px-6"><div className="lg:hidden"><Sheet open={menuOpen} onOpenChange={setMenuOpen}><SheetTrigger asChild><Button variant="ghost" size="icon" aria-label="فتح القائمة"><Menu /></Button></SheetTrigger><SheetContent side="right" className="w-[290px] border-sidebar-border p-0">{sidebar}</SheetContent></Sheet></div><div className="hidden lg:block"><Logo compact /></div><div className="min-w-0 text-center"><div className="font-display text-sm font-bold sm:text-base">{titles[location.pathname] ?? "جملة مارت"}</div><div className="mt-1 hidden text-[10px] text-muted-foreground sm:block">إدارة تجارتك بثقة وسهولة</div></div><Button asChild variant="outline" size="sm" className="relative rounded-full px-3"><Link to="/notifications"><Bell /><span className="hidden sm:inline">الإشعارات</span>{unread > 0 && <span className="absolute -left-1 -top-1 grid size-5 place-items-center rounded-full bg-offer text-[9px] font-bold text-offer-foreground">{unread}</span>}</Link></Button></div></header>
    <main className="mx-auto max-w-[1500px] px-4 py-6 pb-28 sm:px-6 sm:py-8 sm:pb-28 lg:pb-24">{children}</main>
    {role === "retailer" && <div className="no-print fixed inset-x-4 bottom-4 z-30 mx-auto max-w-md lg:inset-x-auto lg:left-8 lg:mx-0"><button onClick={() => setIsOpen(true)} className="premium-gradient flex h-14 w-full items-center justify-between rounded-2xl px-5 text-primary-foreground shadow-2xl transition-transform hover:-translate-y-0.5"><span className="flex items-center gap-2 text-sm font-bold"><ShoppingBag />العربة <span className="rounded-full bg-primary-foreground/15 px-2 py-0.5 text-xs">{count}</span></span><span className="flex items-center gap-1 text-xs">مراجعة الطلب<ChevronLeft /></span></button></div>}
    <CartDrawer />
  </div></div>;
}
