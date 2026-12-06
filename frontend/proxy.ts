import { NextResponse, type NextRequest } from "next/server"

export function proxy(request: NextRequest) {
  // Frontend-only phase: auth/Supabase enforcement disabled.
  void request
  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
}
