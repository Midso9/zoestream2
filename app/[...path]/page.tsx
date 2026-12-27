import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export default async function UnknownPage() {
  const supabase = await createClient()
  const { data: siteControl } = await supabase
    .from('zoe_site_control')
    .select('maintenance_enabled')
    .eq('id', true)
    .maybeSingle()

  if (siteControl?.maintenance_enabled) redirect('/maintenance')
  notFound()
}
