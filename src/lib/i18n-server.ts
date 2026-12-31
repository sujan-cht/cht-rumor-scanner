import { cookies } from "next/headers";
import type { Locale } from "./constants";

export const LOCALE_COOKIE = "cht_lang";

export async function getServerLocale(): Promise<Locale> {
  const jar = await cookies();
  const val = jar.get(LOCALE_COOKIE)?.value;
  return val === "en" ? "en" : "bn";
}
