import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft, CirclePlay, Package, Search } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { updateOrderStatus } from '@/app/admin/actions'
import { AdminNavigation, roleHomePath } from '@/components/admin-navigation'

const fulfillmentLabels: Record<string, string> = {
  awaiting_payment: 'Paiement en attente', queued: 'À traiter', processing: 'En cours',
  preparing: 'Préparation', delivered: 'Livrée', delivery_issue: 'Incident de livraison', cancelled: 'Annulée',
}
const nextFulfillment: Record<string, string[]> = {
  awaiting_payment: ['queued'], queued: ['processing'], processing: ['preparing', 'delivery_issue'],
  preparing: ['delivery_issue', 'delivered'], delivery_issue: ['processing', 'preparing', 'delivered'], delivered: [], cancelled: [],
}

export default async function OrdersAdminPage({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string; q?: string }> }) {
  const { error, saved, q } = await searchParams
  const filter = (q ?? '').trim().slice(0, 80).replace(/[%_\\]/g, '')
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (!profile || !['admin', 'super_admin'].includes(profile.role)) redirect(roleHomePath(profile?.role))
  let orderQuery = supabase.from('orders').select('id,order_number,user_id,plan_name,amount_cents,payment_status,fulfillment_status,created_at').order('created_at', { ascending: false })
  if (filter) orderQuery = orderQuery.ilike('order_number', `%${filter}%`)
  const { data: orders } = await orderQuery.limit(50)
  const admin = createAdminClient()
  const emailByUser = new Map<string, string>()
  await Promise.all((orders ?? []).map(async (order) => {
    const { data } = await admin.auth.admin.getUserById(order.user_id)
    if (data.user?.email) emailByUser.set(order.user_id, data.user.email)
  }))
  return <main className="admin-layout"><aside className="admin-sidebar"><Link className="brand" href="/"><span className="brand-mark"><CirclePlay size={17} fill="currentColor"/></span><span>zoe<span className="brand-light">stream</span></span></Link><p className="admin-label">ESPACE DE GESTION</p><AdminNavigation role={profile.role} active="/admin/orders"/></aside><section className="admin-content"><div className="admin-topbar"><Link className="back-home" href="/admin"><ArrowLeft size={13}/> Tableau de bord</Link><span>{profile.role.replace('_', ' ')}</span></div><h1>Commandes</h1><p className="admin-subtitle">Consultez les achats et suivez la préparation manuelle.</p><form className="admin-search-form" role="search"><label htmlFor="order-search">Rechercher par référence</label><div><input id="order-search" name="q" type="search" maxLength={80} defaultValue={filter} placeholder="Ex. ZS-…"/><button className="button button-outline button-small" type="submit"><Search size={13}/> Rechercher</button></div></form>{error && <div className="auth-error" role="alert">La mise à jour n’a pas été enregistrée. Vérifiez le statut choisi.</div>}{saved && <div className="auth-success" role="status">Le statut de la commande a été mis à jour.</div>}<section className="admin-panel"><h2><Package size={16}/> Dernières commandes</h2>{orders?.length ? orders.map((order) => <article className="admin-order-card" key={order.id}><div className="admin-order-summary"><span><b>{order.order_number}</b><small>{emailByUser.get(order.user_id) ?? 'Client'} · {new Date(order.created_at).toLocaleString('fr-FR')}</small></span><span>{order.plan_name}<small>{(order.amount_cents / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</small></span><span className={order.payment_status === 'paid' ? 'plan-status active' : 'plan-status'}>{order.payment_status === 'paid' ? 'Payée' : order.payment_status === 'pending' ? 'En attente' : order.payment_status}</span></div><form className="admin-status-form" action={updateOrderStatus}><input type="hidden" name="orderId" value={order.id}/><label htmlFor={`status-${order.id}`}>État de préparation</label><select id={`status-${order.id}`} name="status" defaultValue={order.fulfillment_status}>{[order.fulfillment_status, ...(nextFulfillment[order.fulfillment_status] ?? [])].map((value) => <option key={value} value={value}>{fulfillmentLabels[value]}</option>)}</select><button className="button button-outline" type="submit">Enregistrer</button></form>{order.payment_status !== 'paid' && <p className="order-note">La préparation ne peut commencer qu’après confirmation du paiement par Stripe.</p>}</article>) : <div className="admin-empty">Aucune commande n’a encore été enregistrée.</div>}</section></section></main>
}
