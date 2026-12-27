import { redirect } from 'next/navigation'
import { SiteMaintenance } from '@/components/site-status-display'
import { createClient } from '@/lib/supabase/server'

export default async function MaintenancePage({ searchParams }: { searchParams: Promise<{ login?: string }> }) {
  const [{ login }, supabase] = await Promise.all([searchParams, createClient()])
  const { data: control } = await supabase
    .from('zoe_site_control')
    .select('maintenance_enabled,maintenance_message')
    .eq('id', true)
    .maybeSingle()

  if (!control?.maintenance_enabled) redirect('/')
  return <SiteMaintenance message={control.maintenance_message} loginNotice={login === 'blocked'} />
}
