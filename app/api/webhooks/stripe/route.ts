import { NextResponse } from 'next/server'
import Stripe from 'stripe'
import { stripe } from '@/lib/stripe'
import { createAdminClient } from '@/lib/supabase/admin'

const transientFailure = () => NextResponse.json({ error: 'Webhook temporarily unavailable.' }, { status: 503 })

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  const signature = request.headers.get('stripe-signature')
  if (!secret) return transientFailure()
  if (!signature) return NextResponse.json({ error: 'Invalid webhook request.' }, { status: 400 })

  const payload = await request.text()
  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(payload, signature, secret)
  } catch {
    return NextResponse.json({ error: 'Invalid webhook request.' }, { status: 400 })
  }

  let orderId: string | null = null
  let userId: string | null = null
  let sessionId: string | null = null
  let paymentIntentId: string | null = null
  let amountCents: number | null = null
  let currency: string | null = null
  let checkoutPaid = false
  let refunded = false
  let disputeStatus: string | null = null

  if (event.type.startsWith('checkout.session.')) {
    const session = event.data.object as Stripe.Checkout.Session
    if (event.type === 'checkout.session.completed' && session.payment_status !== 'paid') {
      return NextResponse.json({ received: true, awaitingPayment: true })
    }
    orderId = session.metadata?.order_id ?? null
    userId = session.metadata?.user_id ?? session.client_reference_id ?? null
    if (session.metadata?.user_id && session.client_reference_id && session.metadata.user_id !== session.client_reference_id) {
      return NextResponse.json({ error: 'Invalid payment reference.' }, { status: 400 })
    }
    sessionId = session.id
    paymentIntentId = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id ?? null
    amountCents = session.amount_total
    currency = session.currency
    checkoutPaid = session.payment_status === 'paid'
  } else if (event.type === 'charge.refunded' || event.type === 'charge.dispute.created' || event.type === 'charge.dispute.closed') {
    try {
      const charge = event.type === 'charge.refunded'
        ? event.data.object as Stripe.Charge
        : await stripe.charges.retrieve((event.data.object as Stripe.Dispute).charge as string)
      paymentIntentId = typeof charge.payment_intent === 'string' ? charge.payment_intent : charge.payment_intent?.id ?? null
      if (!paymentIntentId) return NextResponse.json({ error: 'Invalid payment reference.' }, { status: 400 })
      const intent = await stripe.paymentIntents.retrieve(paymentIntentId)
      orderId = intent.metadata.order_id ?? null
      userId = intent.metadata.user_id ?? null
      amountCents = charge.amount
      currency = charge.currency
      refunded = charge.refunded
      if (event.type === 'charge.dispute.closed') disputeStatus = (event.data.object as Stripe.Dispute).status
    } catch {
      return transientFailure()
    }
  } else {
    return NextResponse.json({ received: true })
  }

  if (!orderId || !userId || amountCents === null || !currency) {
    return NextResponse.json({ error: 'Invalid payment reference.' }, { status: 400 })
  }

  const admin = createAdminClient()
  const { error } = await admin.rpc('process_zoe_stripe_event_secure', {
    p_event_id: event.id,
    p_event_type: event.type,
    p_order_id: orderId,
    p_session_id: sessionId,
    p_payment_intent_id: paymentIntentId,
    p_user_id: userId,
    p_amount_cents: amountCents,
    p_currency: currency,
    p_checkout_paid: checkoutPaid,
    p_refunded: refunded,
    p_dispute_status: disputeStatus,
  })
  if (error) return transientFailure()
  return NextResponse.json({ received: true })
}
