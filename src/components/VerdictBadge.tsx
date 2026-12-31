import {
  AlertTriangle,
  BadgeCheck,
  Clock,
  Cpu,
  HelpCircle,
  ImageOff,
  Scale,
  SmilePlus,
  XCircle,
} from "lucide-react";
import { getVerdictMeta, type Locale } from "@/lib/constants";

function VerdictIcon({ verdict, className }: { verdict: string; className: string }) {
  switch (verdict) {
    case "FALSE":
      return <XCircle className={className} aria-hidden="true" />;
    case "MISLEADING":
      return <AlertTriangle className={className} aria-hidden="true" />;
    case "ALTERED_AI":
      return <Cpu className={className} aria-hidden="true" />;
    case "OUT_OF_CONTEXT":
      return <Clock className={className} aria-hidden="true" />;
    case "FAKE_PHOTOCARD":
      return <ImageOff className={className} aria-hidden="true" />;
    case "SATIRE_AS_FACT":
      return <SmilePlus className={className} aria-hidden="true" />;
    case "DISPUTED_UNVERIFIED":
      return <Scale className={className} aria-hidden="true" />;
    case "NEEDS_CONTEXT":
      return <HelpCircle className={className} aria-hidden="true" />;
    case "TRUE":
      return <BadgeCheck className={className} aria-hidden="true" />;
    default:
      return <Scale className={className} aria-hidden="true" />;
  }
}

export function VerdictBadge({
  verdict,
  locale,
  size = "sm",
  short = false,
}: {
  verdict: string;
  locale: Locale;
  size?: "xs" | "sm" | "lg";
  short?: boolean;
}) {
  const meta = getVerdictMeta(verdict);
  const label = short
    ? locale === "bn"
      ? meta.shortBn
      : meta.shortEn
    : locale === "bn"
    ? meta.labelBn
    : meta.labelEn;

  const sizeClass =
    size === "lg"
      ? "px-3.5 py-1.5 text-sm font-bold gap-2"
      : size === "xs"
      ? "px-2 py-0.5 text-[11px] font-bold gap-1"
      : "px-2.5 py-1 text-xs font-bold gap-1.5";

  const iconClass = size === "lg" ? "h-4 w-4 shrink-0" : "h-3.5 w-3.5 shrink-0";

  return (
    <span
      className={`inline-flex items-center rounded border tracking-wide uppercase ${meta.badgeClass} ${sizeClass}`}
    >
      <VerdictIcon verdict={meta.key} className={iconClass} />
      <span>{label}</span>
    </span>
  );
}
