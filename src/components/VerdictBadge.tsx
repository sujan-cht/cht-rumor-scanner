import type { Locale } from "@/lib/constants";
import { VERDICT_STYLE_MAP, normalizeVerdictGroup } from "@/lib/editorial-data";

export function VerdictBadge({
  verdict,
  locale,
  size = "sm",
  short = false,
}: {
  verdict: string;
  locale: Locale;
  size?: "xs" | "sm" | "md";
  short?: boolean;
}) {
  const group = normalizeVerdictGroup(verdict);
  const style = VERDICT_STYLE_MAP[group];
  const label =
    locale === "bn"
      ? style.labelBn
      : short
      ? style.shortEn
      : style.labelEn.toUpperCase();

  const sizing =
    size === "xs"
      ? "px-2 py-0.5 text-[10.5px] leading-tight"
      : size === "md"
      ? "px-3 py-1 text-xs leading-tight"
      : "px-2.5 py-0.5 text-[11px] leading-tight";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-bold tracking-wide uppercase whitespace-nowrap ${sizing} ${style.pillClass}`}
    >
      <span
        className="h-1.5 w-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: style.hexText }}
        aria-hidden="true"
      />
      <span>{label}</span>
    </span>
  );
}
