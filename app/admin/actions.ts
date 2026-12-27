'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { SHOWCASE_SLOTS, type ShowcaseItem, type ShowcaseSlot } from '@/lib/showcase-content'
import { createSignedShowcaseUpload, ensureShowcaseBucket, getShowcaseItems, writeShowcaseItems } from '@/lib/showcase-storage'

const commercialRoles = ['commercial', 'admin', 'super_admin']
const supportRoles = ['support', 'admin', 'super_admin']
const adminRoles = ['admin', 'super_admin']
const superAdminRoles = ['super_admin']

async function authorize(roles: string[]) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (!profile || !roles.includes(profile.role)) redirect('/admin')
  return supabase
}

function parsePlan(formData: FormData) {
  const id = String(formData.get('id') ?? '')
  const name = String(formData.get('name') ?? '').trim()
  const duration = Number(formData.get('duration_days'))
  const rawPrice = String(formData.get('price') ?? '').trim().replace(',', '.')
  const price = Number(rawPrice)
  const description = String(formData.get('description') ?? '').trim()
  const benefits = String(formData.get('benefits') ?? '').split('\n').map((item) => item.trim()).filter(Boolean)
  const displayOrder = Number(formData.get('display_order'))
  if (!name || name.length > 80 || !Number.isInteger(duration) || duration < 1 || duration > 730 || !Number.isFinite(price) || price <= 0 || price > 10000 || !Number.isInteger(Math.round(price * 100)) || description.length > 300 || benefits.length > 8 || benefits.some((item) => item.length > 140) || !Number.isInteger(displayOrder) || displayOrder < 0 || displayOrder > 999) return null
  return { id, name, duration_days: duration, price_cents: Math.round(price * 100), description, benefits, display_order: displayOrder, is_featured: formData.get('is_featured') === 'on', is_active: formData.get('is_active') === 'on' }
}

export async function createPlan(formData: FormData) {
  const supabase = await authorize(commercialRoles)
  const plan = parsePlan(formData)
  if (!plan) redirect('/admin/offers?error=invalid#new-plan')
  const { id: _id, ...values } = plan
  const { error } = await supabase.from('plans').insert(values)
  if (error) redirect('/admin/offers?error=save#new-plan')
  revalidatePath('/')
  revalidatePath('/admin')
  revalidatePath('/admin/offers')
  redirect('/admin/offers?saved=created')
}

export async function updatePlan(formData: FormData) {
  const supabase = await authorize(commercialRoles)
  const plan = parsePlan(formData)
  if (!plan || !/^[0-9a-f-]{36}$/i.test(plan.id)) redirect('/admin/offers?error=invalid')
  const { id, ...values } = plan
  const { error } = await supabase.from('plans').update(values).eq('id', id)
  if (error) redirect('/admin/offers?error=save')
  revalidatePath('/')
  revalidatePath('/admin')
  revalidatePath('/admin/offers')
  redirect('/admin/offers?saved=updated')
}

export async function replyToSupportTicket(formData: FormData) {
  const supabase = await authorize(supportRoles)
  const ticketId = String(formData.get('ticketId') ?? '')
  const body = String(formData.get('body') ?? '').trim()
  if (!/^[0-9a-f-]{36}$/i.test(ticketId) || body.length < 1 || body.length > 5000) redirect('/admin/support?error=invalid')
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  const { error } = await supabase.rpc('create_zoe_ticket_reply', { p_ticket_id: ticketId, p_body: body, p_is_internal: false })
  if (error) redirect(`/admin/support/${ticketId}?error=reply`)
  revalidatePath(`/admin/support/${ticketId}`)
  revalidatePath('/admin/support')
  revalidatePath(`/account/support/${ticketId}`)
  redirect(`/admin/support/${ticketId}`)
}

export async function updateSupportTicketStatus(formData: FormData) {
  const supabase = await authorize(supportRoles)
  const ticketId = String(formData.get('ticketId') ?? '')
  const status = String(formData.get('status') ?? '')
  if (!/^[0-9a-f-]{36}$/i.test(ticketId) || !['open', 'in_progress', 'waiting_customer', 'resolved', 'closed'].includes(status)) redirect('/admin/support?error=invalid')
  const { error } = await supabase.rpc('update_zoe_ticket_status', { p_ticket_id: ticketId, p_status: status })
  if (error) redirect(`/admin/support/${ticketId}?error=status`)
  revalidatePath(`/admin/support/${ticketId}`)
  revalidatePath('/admin/support')
  revalidatePath('/admin')
  revalidatePath(`/account/support/${ticketId}`)
  redirect(`/admin/support/${ticketId}`)
}

export async function updateOrderStatus(formData: FormData) {
  const supabase = await authorize(adminRoles)
  const orderId = String(formData.get('orderId') ?? '')
  const status = String(formData.get('status') ?? '')
  const allowed = ['queued', 'processing', 'preparing', 'delivered', 'delivery_issue']
  if (!/^[0-9a-f-]{36}$/i.test(orderId) || !allowed.includes(status)) redirect('/admin/orders?error=invalid')
  const { error } = await supabase.rpc('update_zoe_order_fulfillment_status', { p_order_id: orderId, p_new_status: status })
  if (error) redirect('/admin/orders?error=save')
  revalidatePath('/admin')
  revalidatePath('/admin/orders')
  revalidatePath('/account')
  revalidatePath(`/account/orders/${orderId}`)
  redirect('/admin/orders?saved=1')
}

export async function assignUserRole(formData: FormData) {
  const supabase = await authorize(superAdminRoles)
  const targetUserId = String(formData.get('userId') ?? '')
  const role = String(formData.get('role') ?? '')
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(targetUserId) || !['customer', 'support', 'commercial', 'analyst', 'admin', 'super_admin'].includes(role)) redirect('/admin/users?error=invalid')
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  if (user.id === targetUserId) redirect('/admin/users?error=self')
  const { error } = await supabase.rpc('set_zoe_user_role', { p_target_user_id: targetUserId, p_new_role: role })
  if (error) redirect('/admin/users?error=save')
  revalidatePath('/admin/users')
  redirect('/admin/users?saved=1')
}

export async function addInternalSupportNote(formData: FormData) {
  const supabase = await authorize(supportRoles)
  const ticketId = String(formData.get('ticketId') ?? '')
  const body = String(formData.get('body') ?? '').trim()
  if (!/^[0-9a-f-]{36}$/i.test(ticketId) || body.length < 1 || body.length > 5000) redirect('/admin/support?error=invalid')
  const { error } = await supabase.rpc('create_zoe_ticket_reply', { p_ticket_id: ticketId, p_body: body, p_is_internal: true })
  if (error) redirect(`/admin/support/${ticketId}?error=note`)
  revalidatePath(`/admin/support/${ticketId}`)
  revalidatePath('/admin/support')
  redirect(`/admin/support/${ticketId}`)
}

export async function saveAnnouncement(formData: FormData) {
  const supabase = await authorize(adminRoles)
  const enabled = formData.get('enabled') === 'on'
  const title = String(formData.get('title') ?? '').trim()
  const body = String(formData.get('body') ?? '').trim()
  const tone = String(formData.get('tone') ?? '')
  if (title.length > 80 || body.length > 700 || (enabled && (!title || !body)) || !['info', 'success', 'warning'].includes(tone)) redirect('/admin/site?error=invalid')
  const { error } = await supabase.rpc('save_zoe_announcement', { p_enabled: enabled, p_title: title, p_body: body, p_tone: tone })
  if (error) redirect('/admin/site?error=save')
  revalidatePath('/', 'layout')
  revalidatePath('/admin/site')
  redirect('/admin/site?saved=announcement')
}

export async function toggleMaintenance(formData: FormData) {
  const supabase = await authorize(adminRoles)
  const enabled = String(formData.get('enabled') ?? '')
  const message = String(formData.get('message') ?? '').trim()
  if (!['true', 'false'].includes(enabled) || message.length < 5 || message.length > 500) redirect('/admin/site?error=invalid')
  const { error } = await supabase.rpc('set_zoe_maintenance', { p_enabled: enabled === 'true', p_message: message })
  if (error) redirect('/admin/site?error=save')
  revalidatePath('/', 'layout')
  revalidatePath('/admin/site')
  redirect('/admin/site?saved=maintenance')
}

export async function saveShowcaseItem(formData: FormData) {
  await authorize(adminRoles)
  const slot = String(formData.get('slot') ?? '') as ShowcaseSlot
  const title = String(formData.get('title') ?? '').trim()
  const featuredTitle = String(formData.get('featuredTitle') ?? '').trim()
  const label = String(formData.get('label') ?? '').trim()
  const description = String(formData.get('description') ?? '').trim()
  const imageAlt = String(formData.get('imageAlt') ?? '').trim()
  const mediaFit = String(formData.get('mediaFit') ?? '')
  const featuredOrder = Number(formData.get('featuredOrder'))
  const mediaPath = String(formData.get('mediaPath') ?? '').trim()
  const validMediaPath = !mediaPath || (
    mediaPath.startsWith(`media/${slot}/`) &&
    /^media\/(?:left|center|right)\/[0-9a-f-]{36}\.(?:jpg|png|webp|avif|mp4|webm)$/i.test(mediaPath)
  )

  if (
    !SHOWCASE_SLOTS.includes(slot) || !title || title.length > 80 || !featuredTitle || featuredTitle.length > 60 || !label || label.length > 80 ||
    !description || description.length > 320 || !imageAlt || imageAlt.length > 200 ||
    !['cover', 'contain'].includes(mediaFit) || !Number.isInteger(featuredOrder) ||
    featuredOrder < 1 || featuredOrder > SHOWCASE_SLOTS.length || !validMediaPath
  ) redirect(`/admin/showcase?error=invalid#${slot}`)

  const existingItems = await getShowcaseItems()
  const current = existingItems.find((item) => item.slot === slot)
  if (!current) redirect('/admin/showcase?error=invalid')
  const orderConflict = existingItems.find((item) => item.slot !== slot && item.featuredOrder === featuredOrder)
  let savedItems: ShowcaseItem[] = existingItems.map((item) => ({
    ...item,
    featuredOrder: orderConflict && item.slot === orderConflict.slot ? current.featuredOrder : item.featuredOrder,
  }))

  try {
    const admin = await ensureShowcaseBucket()
    const uploadedUrl = mediaPath ? admin.storage.from('zoe-showcase').getPublicUrl(mediaPath).data.publicUrl : null
    const uploadedType = /\.(?:mp4|webm)$/i.test(mediaPath) ? 'video' as const : 'image' as const
    savedItems = savedItems.map((item) => item.slot === slot ? {
      ...item,
      title,
      featuredTitle,
      label,
      description,
      imageAlt,
      mediaFit: mediaFit as ShowcaseItem['mediaFit'],
      featuredOrder,
      ...(uploadedUrl ? { mediaUrl: uploadedUrl, mediaType: uploadedType } : {}),
    } : item)
    await writeShowcaseItems(admin, savedItems)
  } catch {
    redirect(`/admin/showcase?error=save#${slot}`)
  }

  revalidatePath('/', 'page')
  revalidatePath('/admin/showcase')
  redirect(`/admin/showcase?saved=1#${slot}`)
}

export async function createShowcaseUpload(slotValue: string, mimeType: string, size: number) {
  await authorize(adminRoles)
  if (!SHOWCASE_SLOTS.includes(slotValue as ShowcaseSlot) || !Number.isFinite(size) || size < 1 || size > 20 * 1024 * 1024) return { error: 'invalid' as const }
  try {
    return { ...await createSignedShowcaseUpload(slotValue as ShowcaseSlot, mimeType, size), error: null }
  } catch {
    return { error: 'upload' as const }
  }
}
