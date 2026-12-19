import { Check } from "lucide-react";
import { orderStatuses } from "@/lib/marketplace";
import { cn } from "@/lib/utils";

export function OrderStepper({ status }: { status: string }) {
  const steps = orderStatuses.slice(0, 7);
  const current = steps.findIndex((step) => step.value === status);
  if (status === "cancelled") return <div className="rounded-xl bg-destructive/10 p-3 text-center text-sm font-medium text-destructive">تم إلغاء هذا الطلب الفرعي</div>;
  return <div className="no-scrollbar overflow-x-auto pb-2" aria-label="مراحل الطلب"><div className="flex min-w-[620px] items-start">{steps.map((step, index) => { const complete = index <= current; return <div key={step.value} className="relative flex flex-1 flex-col items-center text-center">{index < steps.length - 1 && <div className={cn("absolute right-1/2 top-4 h-0.5 w-full", index < current ? "bg-primary" : "bg-border")} />}<div className={cn("relative z-10 grid size-8 place-items-center rounded-full border-2 bg-card text-[10px] font-bold", complete ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground")}>{index < current ? <Check className="size-4" /> : index + 1}</div><span className={cn("mt-2 max-w-20 text-[9px] leading-4", complete ? "font-bold text-primary" : "text-muted-foreground")}>{step.short}</span></div>; })}</div></div>;
}
