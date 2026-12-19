import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cn("size-10", className)} aria-hidden="true">
      <rect width="48" height="48" rx="14" fill="currentColor" />
      <path d="M13 17h22l-2.2 16H15.2L13 17Z" fill="none" stroke="white" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M18 18v-3a6 6 0 0 1 12 0v3M18 24h12M24 20v9" fill="none" stroke="white" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="35" cy="13" r="5" fill="var(--offer)" />
      <path d="m33 13 1.4 1.4L37 11.8" fill="none" stroke="var(--offer-foreground)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ compact = false, inverse = false }: { compact?: boolean; inverse?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <BrandMark className={cn("shrink-0 text-primary", inverse && "text-primary-foreground")} />
      {!compact && <div className="leading-none"><div className={cn("font-display text-xl font-bold tracking-tight", inverse && "text-primary-foreground")}>جملة مارت</div><div className={cn("mt-1.5 text-[9px] font-semibold tracking-[.16em] text-muted-foreground", inverse && "text-primary-foreground/65")}>JOMLA MART</div></div>}
    </div>
  );
}
