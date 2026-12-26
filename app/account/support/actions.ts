'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function createSupportTicket(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  const subject = String(formData.get('subject') ?? '').trim()
  const category = String(formData.get('category') ?? '')
  const body = String(formData.get('body') ?? '').trim()
  if (subject.length < 3 || subject.length > 160 || body.length < 1 || body.length > 5000) redirect('/account/support?error=invalid#new-ticket')
  const { data: ticketId, error } = await supabase.rpc('create_zoe_support_ticket', { p_subject: subject, p_category: category, p_body: body })
  if (error || !ticketId) redirect('/account/support?error=save#new-ticket')
  revalidatePath('/account/support')
  redirect(`/account/support/${ticketId}`)
}
