'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export function DiscussionLiveRefresh({ userId, discussionId }: { userId: string; discussionId?: string }) {
  const router = useRouter()

  useEffect(() => {
    const supabase = createClient()
    const channel = supabase.channel(`admin-discussions-${userId}-${discussionId ?? 'inbox'}`)
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'admin_discussion_messages',
        ...(discussionId ? { filter: `discussion_id=eq.${discussionId}` } : {}),
      }, () => router.refresh())
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'admin_discussions',
        ...(discussionId ? { filter: `id=eq.${discussionId}` } : {}),
      }, () => router.refresh())
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'admin_discussion_mentions',
        filter: `mentioned_user_id=eq.${userId}`,
      }, () => router.refresh())
      .subscribe()

    return () => { void supabase.removeChannel(channel) }
  }, [discussionId, router, userId])

  return <span className="sr-only" aria-live="polite">Les discussions se mettent à jour automatiquement.</span>
}
