'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function replyToTicket(formData: FormData) {
  const ticketId = String(formData.get('ticketId') ?? '')
  const body = String(formData.get('body') ?? '').trim()
  if (!/^[0-9a-f-]{36}$/i.test(ticketId) || body.length < 1 || body.length > 5000) redirect('/account/support?error=invalid')
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  const { data: ticket } = await supabase.from('support_tickets').select('id,status').eq('id', ticketId).maybeSingle()
  if (!ticket || ['resolved', 'closed'].includes(ticket.status)) redirect('/account/support')
  const { error } = await supabase.rpc('create_zoe_ticket_reply', { p_ticket_id: ticketId, p_body: body, p_is_internal: false })
  if (error) redirect(`/account/support/${ticketId}?error=reply`)
  revalidatePath(`/account/support/${ticketId}`)
  revalidatePath('/account/support')
  redirect(`/account/support/${ticketId}`)
}
