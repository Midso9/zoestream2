'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

const staffRoles = ['support', 'commercial', 'analyst', 'admin', 'super_admin']
const adminRoles = ['admin', 'super_admin']

async function authorize(roles: string[] = staffRoles) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (!profile || !roles.includes(profile.role)) redirect('/account')
  return supabase
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
}

export async function createDiscussion(formData: FormData) {
  const supabase = await authorize()
  const title = String(formData.get('title') ?? '').trim()
  const body = String(formData.get('body') ?? '').trim()
  if (title.length < 3 || title.length > 160 || body.length < 1 || body.length > 5000) redirect('/admin/discussions?error=invalid')
  const { data, error } = await supabase.rpc('create_zoe_discussion', { p_title: title, p_body: body })
  if (error || !data) redirect('/admin/discussions?error=create')
  revalidatePath('/admin/discussions')
  redirect(`/admin/discussions/${data}`)
}

export async function postDiscussionReply(formData: FormData) {
  const supabase = await authorize()
  const discussionId = String(formData.get('discussionId') ?? '')
  const body = String(formData.get('body') ?? '').trim()
  if (!isUuid(discussionId) || body.length < 1 || body.length > 5000) redirect('/admin/discussions?error=invalid')
  const { error } = await supabase.rpc('post_zoe_discussion_message', { p_discussion_id: discussionId, p_body: body })
  if (error) redirect(`/admin/discussions/${discussionId}?error=send`)
  revalidatePath('/admin/discussions')
  revalidatePath(`/admin/discussions/${discussionId}`)
  redirect(`/admin/discussions/${discussionId}`)
}

export async function markDiscussionMentionsRead(formData: FormData) {
  const supabase = await authorize()
  const discussionId = String(formData.get('discussionId') ?? '')
  if (!isUuid(discussionId)) redirect('/admin/discussions')
  await supabase.rpc('mark_zoe_discussion_mentions_read', { p_discussion_id: discussionId })
  revalidatePath('/admin/discussions')
  revalidatePath(`/admin/discussions/${discussionId}`)
  const destination = formData.get('destination') === 'thread' ? `/admin/discussions/${discussionId}` : '/admin/discussions'
  redirect(destination)
}

export async function updateDiscussionState(formData: FormData) {
  const supabase = await authorize(adminRoles)
  const discussionId = String(formData.get('discussionId') ?? '')
  const setting = String(formData.get('setting') ?? '')
  const enabledValue = String(formData.get('enabled') ?? '')
  if (!isUuid(discussionId) || !['pin', 'archive'].includes(setting) || !['true', 'false'].includes(enabledValue)) redirect('/admin/discussions?error=invalid')
  const { error } = await supabase.rpc('update_zoe_discussion_state', {
    p_discussion_id: discussionId, p_setting: setting, p_enabled: enabledValue === 'true',
  })
  if (error) redirect(`/admin/discussions/${discussionId}?error=update`)
  revalidatePath('/admin/discussions')
  revalidatePath(`/admin/discussions/${discussionId}`)
  redirect(`/admin/discussions/${discussionId}`)
}
