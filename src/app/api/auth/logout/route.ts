import { NextResponse } from "next/server";
import {
  CSRF_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  destroyCurrentSession,
} from "@/lib/auth";

export async function POST() {
  await destroyCurrentSession();
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE_NAME);
  res.cookies.delete("cht_session");
  res.cookies.delete("__Host-cht_session");
  res.cookies.delete(CSRF_COOKIE_NAME);
  res.headers.set("Clear-Site-Data", '"cookies", "storage"');
  return res;
}
