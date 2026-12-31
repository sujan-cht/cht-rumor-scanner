import { NextResponse } from "next/server";
import { verifyEditorialRequest } from "@/lib/auth";

export async function GET(request: Request) {
  const user = await verifyEditorialRequest(request);
  if (!user) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 200 });
  }
  return NextResponse.json({ authenticated: true, user });
}
