"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getDistrictLabel, getPlatformLabel, getVerdictMeta, type Locale } from "@/lib/constants";

interface StatsChartsProps {
  byVerdict: Record<string, number>;
  byPlatform: Record<string, number>;
  byDistrict: Record<string, number>;
  locale: Locale;
  compact?: boolean;
}

export function StatsCharts({
  byVerdict,
  byPlatform,
  byDistrict,
  locale,
  compact = false,
}: StatsChartsProps) {
  const verdictData = Object.entries(byVerdict)
    .map(([key, count]) => {
      const meta = getVerdictMeta(key);
      return {
        key,
        name: locale === "bn" ? meta.shortBn : meta.shortEn,
        count,
        color: meta.chartColor,
      };
    })
    .sort((a, b) => b.count - a.count);

  const platformData = Object.entries(byPlatform)
    .map(([key, count]) => ({
      key,
      name: getPlatformLabel(key, locale),
      count,
    }))
    .sort((a, b) => b.count - a.count);

  const districtData = Object.entries(byDistrict)
    .map(([key, count]) => ({
      key,
      name: getDistrictLabel(key, locale),
      count,
    }))
    .sort((a, b) => b.count - a.count);

  const chartHeight = compact ? 220 : 280;

  return (
    <div className="grid gap-6 md:grid-cols-3">
      {/* By Verdict */}
      <figure className="surface-card rounded-lg p-4">
        <figcaption className="font-display mb-3 text-sm font-bold">
          {locale === "bn" ? "রায় অনুযায়ী বিভাজন" : "By Verdict Type"}
        </figcaption>
        <div style={{ width: "100%", height: chartHeight }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={verdictData}
                dataKey="count"
                nameKey="name"
                innerRadius={compact ? 42 : 56}
                outerRadius={compact ? 74 : 92}
                paddingAngle={2}
              >
                {verdictData.map((entry) => (
                  <Cell key={entry.key} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <ul className="mt-2 space-y-1 text-xs">
          {verdictData.map((v) => (
            <li key={v.key} className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 truncate">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: v.color }}
                  aria-hidden="true"
                />
                <span className="truncate">{v.name}</span>
              </span>
              <span className="font-mono font-semibold">{v.count}</span>
            </li>
          ))}
        </ul>
      </figure>

      {/* By Platform */}
      <figure className="surface-card rounded-lg p-4">
        <figcaption className="font-display mb-3 text-sm font-bold">
          {locale === "bn" ? "প্ল্যাটফর্ম উৎস" : "By Platform Source"}
        </figcaption>
        <div style={{ width: "100%", height: chartHeight }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={platformData}
              layout="vertical"
              margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
              <XAxis type="number" allowDecimals={false} fontSize={11} />
              <YAxis type="category" dataKey="name" width={92} fontSize={11} />
              <Tooltip />
              <Bar dataKey="count" fill="#0f4c5c" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </figure>

      {/* By District */}
      <figure className="surface-card rounded-lg p-4">
        <figcaption className="font-display mb-3 text-sm font-bold">
          {locale === "bn" ? "জেলা ভিত্তিক প্রবণতা" : "By District / Region"}
        </figcaption>
        <div style={{ width: "100%", height: chartHeight + 24 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={districtData}
              margin={{ top: 8, right: 12, left: -12, bottom: 48 }}
            >
              <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
              <XAxis
                dataKey="name"
                fontSize={11}
                angle={-22}
                textAnchor="end"
                dy={6}
                interval={0}
              />
              <YAxis allowDecimals={false} fontSize={11} />
              <Tooltip />
              <Bar dataKey="count" fill="#b45309" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </figure>
    </div>
  );
}
