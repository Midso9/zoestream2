import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft, CirclePlay, Clock3, LifeBuoy, PackageCheck, ShieldCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'

const paymentLabels: Record<string,string> = { pending: 'En attente', paid: 'Payé', failed: 'Échoué', cancelled: 'Annulé', refunded: 'Remboursé', partially_refunded: 'Partiellement remboursé', disputed: 'Litige en cours', dispute_lost: 'Litige perdu' }
const fulfillmentLabels: Record<string,string> = { awaiting_payment: 'En attente de paiement', queued: 'En attente de traitement', processing: 'En cours de traitement', preparing: 'Préparation', delivered: 'Livrée', delivery_issue: 'Problème de livraison', cancelled: 'Annulée' }

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  const { data: order } = await supabase.from('orders').select('id,order_number,plan_name,amount_cents,payment_status,fulfillment_status,created_at').eq('id', id).maybeSingle()
  if (!order) notFound()
  const { data: ticket } = await supabase.from('support_tickets').select('id').eq('order_id', id).maybeSingle()
  return <main className="account-shell"><header className="account-header"><Link className="brand" href="/"><span className="brand-mark"><CirclePlay size={18} fill="currentColor"/></span><span>zoe<span className="brand-light">stream</span></span></Link><Link className="back-home" href="/account"><ArrowLeft size={14}/> Mon espace</Link></header><section className="account-main order-detail"><span className="eyebrow eyebrow-cyan">DÉTAIL DE VOTRE COMMANDE</span><h1>{order.order_number}</h1><p>Commande du {new Date(order.created_at).toLocaleDateString('fr-FR')}</p><section className="admin-panel order-detail-card"><h2><PackageCheck size={17}/> {order.plan_name}</h2><dl className="order-detail-grid"><div><dt>Montant</dt><dd>{(order.amount_cents / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</dd></div><div><dt>Paiement</dt><dd><span className={order.payment_status === 'paid' ? 'plan-status active' : 'plan-status'}>{paymentLabels[order.payment_status] ?? order.payment_status}</span></dd></div><div><dt>Préparation</dt><dd>{fulfillmentLabels[order.fulfillment_status] ?? order.fulfillment_status}</dd></div></dl><div className="order-detail-notice">{order.payment_status === 'paid' ? <><Clock3 size={17}/> Notre équipe prépare votre accès manuellement après confirmation du paiement. Aucun identifiant n’est envoyé automatiquement.</> : <><ShieldCheck size={17}/> Les identifiants d’accès ne figurent pas dans ce récapitulatif. Une fois la commande préparée, ils seront communiqués de façon sécurisée.</>}</div></section><section className="admin-panel"><h2><LifeBuoy size={16}/> Assistance</h2>{ticket ? <Link className="button button-outline" href={`/account/support/${ticket.id}`}>Ouvrir le ticket lié à cette commande</Link> : <Link className="button button-outline" href="/account/support">Contacter le support sécurisé</Link>}</section></section></main>
}
