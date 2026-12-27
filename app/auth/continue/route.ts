import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

function safeNextPath(value: string | null) {
  if (!value?.startsWith('/') || value.startsWith('//') || value.includes('\\')) return null
  const parsed = new URL(value, 'https://zoestream.invalid')
  return parsed.origin === 'https://zoestream.invalid' ? `${parsed.pathname}${parsed.search}${parsed.hash}` : null
}

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.redirect(new URL('/auth/login?error=login', request.url))

  const [{ data: profile }, { data: control }] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', user.id).maybeSingle(),
    supabase.from('zoe_site_control').select('maintenance_enabled').eq('id', true).maybeSingle(),
  ])

  if (control?.maintenance_enabled) {
    if (profile?.role === 'admin' || profile?.role === 'super_admin') {
      return NextResponse.redirect(new URL('/admin', request.url))
    }
    return NextResponse.redirect(new URL('/auth/login?error=not-admin&next=%2Fadmin', request.url))
  }
  return NextResponse.redirect(new URL(safeNextPath(request.nextUrl.searchParams.get('next')) ?? '/account', request.url))
}
