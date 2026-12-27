import { createClient } from '@/lib/supabase/server'
import { getShowcaseItems } from '@/lib/showcase-storage'
import { TelegramMiniApp } from '@/components/telegram/mini-app'
import type { Plan } from '@/components/home-page'

export const metadata = {
  title: 'ZoeStream dans Telegram',
  description: 'Les offres, les nouveautés, ton espace et le support ZoeStream directement dans Telegram.',
}

export default async function TelegramPage() {
  const supabase = await createClient()
  const [{ data: { user } }, { data: plans }] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from('plans').select('id,name,duration_days,price_cents,description,benefits,is_featured').eq('is_active', true).order('display_order'),
  ])
  const showcaseItems = await getShowcaseItems()
  return <TelegramMiniApp plans={(plans ?? []) as Plan[]} showcaseItems={showcaseItems} isAuthenticated={Boolean(user)} />
}
