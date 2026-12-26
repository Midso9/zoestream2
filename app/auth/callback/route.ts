import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code')
  const requestedNext = request.nextUrl.searchParams.get('next')
  const requestedNextUrl = requestedNext?.startsWith('/') && !requestedNext.startsWith('//') && !requestedNext.includes('\\')
    ? new URL(requestedNext, request.url)
    : null
  const nextUrl = requestedNextUrl?.origin === request.nextUrl.origin ? requestedNextUrl : new URL('/account', request.url)
  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(nextUrl)
  }
  return NextResponse.redirect(new URL('/auth/login?error=confirmation', request.url))
}
