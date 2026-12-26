import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Check, CirclePlay, Clock3, Headset } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { stripe } from '@/lib/stripe'

export default async function CheckoutSuccessPage({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const { session_id: sessionId } = await searchParams
  if (!sessionId) redirect('/account')
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  let paid = false
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId)
    if (session.client_reference_id !== user.id || session.metadata?.user_id !== user.id) redirect('/account')
    paid = session.payment_status === 'paid'
  } catch {
    redirect('/account')
  }
  return <main className="checkout-page"><header className="account-header"><Link className="brand" href="/"><span className="brand-mark"><CirclePlay size={18} fill="currentColor"/></span><span>zoe<span className="brand-light">stream</span></span></Link><Link className="back-home" href="/account">Mon espace</Link></header><section className="checkout-content success-content"><span className="success-icon">{paid ? <Check size={30}/> : <Clock3 size={27}/>}</span><span className="eyebrow eyebrow-cyan">{paid ? 'PAIEMENT CONFIRMÉ' : 'PAIEMENT EN VÉRIFICATION'}</span><h1>{paid ? 'Merci pour votre commande.' : 'Nous vérifions votre paiement.'}</h1><p>{paid ? 'Votre paiement a bien été confirmé. Notre équipe prépare votre accès et vous informera dès qu’il sera disponible dans votre espace client.' : 'La confirmation du paiement peut prendre quelques instants. Retrouvez le statut actualisé dans votre espace client.'}</p><Link className="button button-cyan" href="/account">Voir mes commandes <Check size={15}/></Link><div className="notice-box"><Headset size={16}/> Une question sur votre commande ? <Link href="/account/support">Ouvrir un ticket de support</Link></div></section></main>
}
