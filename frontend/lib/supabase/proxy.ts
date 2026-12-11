import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

const protectedPrefixes = ["/principal-dashboard", "/accountant-dashboard", "/examination-dashboard", "/student-dashboard"]

function isProtectedPath(pathname: string) {
  return protectedPrefixes.some((p) => pathname === p || pathname.startsWith(p + "/"))
}

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request })
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return response

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        )
      },
    },
  })

  const { data: { user } } = await supabase.auth.getUser()
  const pathname = request.nextUrl.pathname
  const isAuthRoute = pathname.startsWith("/login") || pathname.startsWith("/auth")

  if (!user && isProtectedPath(pathname)) {
    const u = request.nextUrl.clone()
    u.pathname = "/login"
    u.searchParams.set("next", pathname + request.nextUrl.search)
    return NextResponse.redirect(u)
  }
  if (user && isAuthRoute) {
    const u = request.nextUrl.clone()
    u.pathname = "/principal-dashboard"
    u.search = ""
    return NextResponse.redirect(u)
  }
  return response
}
