import { type NextRequest } from 'next/server'
import { updateSession } from '@/utils/supabase/middleware'

export async function proxy(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  matcher: [
    /*
     * Only run Supabase auth session refresh/check on admin routes and authenticated upload API.
     * Public pages & public APIs don't require auth checks, saving 2-4s of proxy roundtrip time.
     */
    '/admin/:path*',
    '/api/admin/:path*',
    '/api/upload',
  ],
}
