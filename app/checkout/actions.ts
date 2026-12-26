'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { stripe } from '@/lib/stripe'

function getSiteUrl() {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL
  if (configuredUrl) return configuredUrl.replace(/\/+$/, '')
  if (process.env.VERCEL_ENV === 'production') return 'https://www.zoestream.online'
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`
  return process.env.NEXT_PUBLIC_SUPABASE_REDIRECT_URL?.replace(/\/auth\/callback.*$/, '') ?? 'http://localhost:3000'
}

export async function startCheckout(formData: FormData) {
  const planId = String(formData.get('planId') ?? '')
  const intentValue = String(formData.get('intentId') ?? '')
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  if (!uuidPattern.test(planId) || !uuidPattern.test(intentValue)) redirect('/?checkout=invalid#offers')

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect(`/auth/login?mode=signup&plan=${encodeURIComponent(planId)}`)

  const { data: allowed, error: limitError } = await supabase.rpc('consume_zoe_checkout_limit')
  if (limitError) redirect('/?checkout=unavailable#offers')
  if (!allowed) redirect(`/checkout?plan=${encodeURIComponent(planId)}&rateLimited=1`)

  const { data: plan, error: planError } = await supabase.from('plans')
    .select('id')
    .eq('id', planId)
    .eq('is_active', true)
    .maybeSingle()
  if (planError || !plan) redirect('/?checkout=unavailable#offers')

  const admin = createAdminClient()
  const { data: orderResult, error: orderError } = await admin.rpc('create_zoe_checkout_order', {
    p_user_id: user.id,
    p_plan_id: plan.id,
    p_checkout_intent_id: intentValue,
  })
  const orderReference = Array.isArray(orderResult) ? orderResult[0] : orderResult
  if (orderError || !orderReference?.order_id) redirect('/?checkout=unavailable#offers')

  const { data: order, error: storedOrderError } = await admin.from('orders')
    .select('id,plan_name,amount_cents,payment_status,stripe_session_id')
    .eq('id', orderReference.order_id)
    .eq('user_id', user.id)
    .maybeSingle()
  if (storedOrderError || !order || order.amount_cents <= 0) redirect('/?checkout=unavailable#offers')

  let session = null
  if (order.stripe_session_id) {
    try {
      session = await stripe.checkout.sessions.retrieve(order.stripe_session_id)
    } catch {
      redirect('/?checkout=unavailable#offers')
    }
  }
  if (session?.status === 'complete') redirect(`/checkout/success?session_id=${encodeURIComponent(session.id)}`)
  if (session?.status === 'expired') redirect(`/checkout?plan=${encodeURIComponent(planId)}&cancelled=1`)

  if (!session) {
    const siteUrl = getSiteUrl()
    try {
      session = await stripe.checkout.sessions.create({
        mode: 'payment',
        ui_mode: 'hosted_page',
        line_items: [{
          price_data: {
            currency: 'eur',
            product_data: { name: `Zoe Stream — ${order.plan_name}`, description: `Abonnement Zoe Stream pour ${order.plan_name}` },
            unit_amount: order.amount_cents,
          },
          quantity: 1,
        }],
        ...(user.email ? { customer_email: user.email } : {}),
        client_reference_id: user.id,
        metadata: { order_id: order.id, user_id: user.id, plan_id: plan.id },
        payment_intent_data: { metadata: { order_id: order.id, user_id: user.id } },
        success_url: `${siteUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${siteUrl}/checkout?plan=${encodeURIComponent(plan.id)}&cancelled=1`,
      }, { idempotencyKey: `zoe-checkout-${intentValue}` })
    } catch {
      redirect('/?checkout=unavailable#offers')
    }
    const { error: attachError } = await admin.rpc('attach_zoe_checkout_session', {
      p_order_id: order.id,
      p_user_id: user.id,
      p_session_id: session.id,
    })
    if (attachError) redirect('/?checkout=unavailable#offers')
  }

  if (!session.url) redirect('/?checkout=unavailable#offers')
  redirect(session.url)
}
