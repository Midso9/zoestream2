import { createClient } from '@/lib/supabase/server'
import { HomePage, type Plan } from '@/components/home-page'
import { getShowcaseItems } from '@/lib/showcase-storage'

async function getPlans(): Promise<Plan[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('plans')
    .select('id, name, duration_days, price_cents, description, benefits, is_featured')
    .eq('is_active', true)
    .order('display_order')
  if (error) return []
  return (data ?? []) as Plan[]
}

export default async function Page() {
  const supabase = await createClient()
  const [{ data: { user } }, plans, showcaseItems] = await Promise.all([supabase.auth.getUser(), getPlans(), getShowcaseItems()])
  let isAdmin = false
  if (user) {
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
    isAdmin = profile?.role === 'admin' || profile?.role === 'super_admin'
  }
  return <HomePage plans={plans} isAuthenticated={Boolean(user)} isAdmin={isAdmin} showcaseItems={showcaseItems} />
}
