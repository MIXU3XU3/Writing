/**
 * proxy.ts — route protection (Next.js 16 proxy convention).
 *
 * SUPABASE MODE: verifies the Supabase session (and refreshes expiring
 * tokens — required by @supabase/ssr so server components stay logged in).
 * DEMO MODE (no env vars): falls back to the simple demo cookie.
 */
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';

const PROTECTED = ['/dashboard', '/workspace'];

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED.some((p) => pathname.startsWith(p));

  // ── Supabase mode ──────────────────────────────────────────────────────
  if (SUPABASE_URL && SUPABASE_ANON_KEY) {
    let response = NextResponse.next({ request });

    const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    });

    // getUser() also refreshes the session cookie when needed.
    const { data: { user } } = await supabase.auth.getUser();

    if (isProtected && !user) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    return response;
  }

  // ── Demo mode ──────────────────────────────────────────────────────────
  if (!isProtected) return NextResponse.next();

  const auth = request.cookies.get('luminadoc-auth');
  if (!auth?.value) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api).*)'],
};
