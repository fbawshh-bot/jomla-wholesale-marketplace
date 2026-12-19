import type { ReactNode } from "react";
import { AlertCircle, Inbox, LoaderCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { statusLabel, statusTone } from "@/lib/marketplace";
import { cn } from "@/lib/utils";

export function PageTitle({ eyebrow, title, description, action }: { eyebrow?: string | undefined; title: string; description?: string | undefined; action?: ReactNode | undefined }) {
  return <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><div className="mb-1 text-xs font-bold text-primary">{eyebrow ?? "جملة مارت"}</div><h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>{description && <p className="mt-2 max-w-2xl text-sm leading-7 text-muted-foreground">{description}</p>}</div>{action}</div>;
}

export function StatusBadge({ status }: { status: string }) {
  const tone = statusTone(status);
  return <Badge variant="outline" className={cn("border-transparent font-medium", tone === "success" && "bg-success text-success-foreground", tone === "warning" && "bg-offer/55 text-offer-foreground", tone === "destructive" && "bg-destructive/10 text-destructive", tone === "info" && "bg-info text-info-foreground")}>{statusLabel(status)}</Badge>;
}

export function LoadingGrid({ cards = 6 }: { cards?: number }) {
  return <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">{Array.from({ length: cards }).map((_, index) => <div key={index} className="surface-card overflow-hidden"><Skeleton className="aspect-square w-full" /><div className="space-y-3 p-4"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-3 w-1/2" /><Skeleton className="h-9 w-full" /></div></div>)}</div>;
}

export function LoadingRows() {
  return <div className="space-y-3">{Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-24 w-full rounded-2xl" />)}</div>;
}

export function EmptyState({ title = "لا توجد بيانات بعد", description = "ستظهر البيانات هنا عند توفرها.", action }: { title?: string; description?: string; action?: ReactNode }) {
  return <div className="surface-card flex flex-col items-center px-6 py-14 text-center"><div className="mb-4 grid size-14 place-items-center rounded-2xl bg-secondary text-primary"><Inbox className="size-6" /></div><h3 className="font-display text-base font-bold">{title}</h3><p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{description}</p>{action && <div className="mt-5">{action}</div>}</div>;
}

export function ErrorState({ retry }: { retry?: () => void }) {
  return <div className="surface-card flex flex-col items-center px-6 py-12 text-center"><AlertCircle className="mb-3 size-8 text-destructive" /><h3 className="font-bold">تعذر تحميل البيانات</h3><p className="mt-2 text-sm text-muted-foreground">تحقق من اتصالك وحاول مرة أخرى.</p>{retry && <Button variant="outline" className="mt-5" onClick={retry}>إعادة المحاولة</Button>}</div>;
}

export function SubmitButton({ loading, children, ...props }: React.ComponentProps<typeof Button> & { loading?: boolean }) {
  return <Button {...props} disabled={loading || props.disabled}>{loading && <LoaderCircle className="animate-spin" />}{children}</Button>;
}

export function MetricCard({ label, value, hint, icon, tone = "primary" }: { label: string; value: string; hint?: string; icon: ReactNode; tone?: "primary" | "navy" | "offer" }) {
  return <div className="surface-card relative overflow-hidden p-5"><div className={cn("absolute -left-5 -top-7 size-24 rounded-full opacity-60", tone === "primary" && "bg-secondary", tone === "navy" && "bg-info", tone === "offer" && "bg-offer/35")} /><div className="relative flex items-start justify-between gap-3"><div><div className="text-xs font-medium text-muted-foreground">{label}</div><div className="mt-2 font-display text-xl font-bold sm:text-2xl">{value}</div>{hint && <div className="mt-2 text-[11px] text-muted-foreground">{hint}</div>}</div><div className={cn("grid size-10 shrink-0 place-items-center rounded-xl", tone === "primary" && "bg-primary text-primary-foreground", tone === "navy" && "bg-navy text-navy-foreground", tone === "offer" && "bg-offer text-offer-foreground")}>{icon}</div></div></div>;
}
