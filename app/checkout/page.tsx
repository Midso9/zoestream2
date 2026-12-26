import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft, Check, CirclePlay, ShieldCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { startCheckout } from './actions'

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ plan?: string; cancelled?: string; rateLimited?: string }> }) {
  const { plan: planId, cancelled, rateLimited } = await searchParams
  if (!planId) redirect('/#offers')
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect(`/auth/login?mode=signup&plan=${encodeURIComponent(planId)}`)
  const { data: plan } = await supabase.from('plans').select('id, name, duration_days, price_cents, description, benefits').eq('id', planId).eq('is_active', true).maybeSingle()
  if (!plan) redirect('/#offers')
  const benefits: string[] = Array.isArray(plan.benefits) ? plan.benefits.filter((benefit: unknown): benefit is string => typeof benefit === 'string') : []
  const intentId = crypto.randomUUID()
  return <main className="checkout-page"><header className="account-header"><Link className="brand" href="/"><span className="brand-mark"><CirclePlay size={18} fill="currentColor"/></span><span>zoe<span className="brand-light">stream</span></span></Link><Link className="back-home" href="/account">Mon espace</Link></header><section className="checkout-content"><Link className="back-home" href="/#offers"><ArrowLeft size={14}/> Retour aux offres</Link><div className="checkout-heading"><span className="eyebrow eyebrow-cyan">VOTRE COMMANDE</span><h1>On y est presque.</h1><p>Vérifiez votre offre avant de continuer vers le paiement sécurisé.</p></div>{cancelled && <div className="auth-error" role="status">Le paiement a été interrompu. Votre commande n’a pas été débitée.</div>}{rateLimited && <div className="auth-error" role="alert">Trop de tentatives de paiement. Réessayez dans quelques minutes.</div>}<section className="checkout-card"><div className="checkout-plan-label"><span className="checkout-check"><Check size={16}/></span><span><b>{plan.name}</b><small>{plan.duration_days} jours · accès préparé par notre équipe</small></span></div><div className="checkout-price">{(plan.price_cents / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</div><p className="checkout-description">{plan.description}</p><ul className="plan-benefits">{benefits.map((benefit) => <li key={benefit}><Check size={15}/>{benefit}</li>)}</ul><form action={startCheckout}><input type="hidden" name="planId" value={plan.id}/><input type="hidden" name="intentId" value={intentId}/><button className="button button-cyan checkout-button" type="submit">Continuer vers le paiement <ShieldCheck size={16}/></button></form><p className="checkout-secure"><ShieldCheck size={14}/> Paiement sécurisé par Stripe. Les détails de carte ne sont jamais stockés sur Zoe Stream.</p></section><p className="checkout-contact">Une question ? <Link href="/account/support">Ouvrir un ticket de support</Link></p></section></main>
}
