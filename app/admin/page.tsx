import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AlertCircle, ArrowUpRight, BadgeEuro, CirclePlay, ClipboardList, Headset, Megaphone, MessageSquareText, Package, PanelsTopLeft, Send, Settings2, ShieldCheck, Wrench } from 'lucide-react'
import { AdminNavigation, roleHomePath } from '@/components/admin-navigation'
import { createClient } from '@/lib/supabase/server'

const ticketStatus: Record<string, string> = { open: 'Ouvert', in_progress: 'En cours', waiting_customer: 'En attente client', resolved: 'Résolu', closed: 'Fermé' }

export default async function AdminPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  const { data: profile } = await supabase.from('profiles').select('role, display_name').eq('id', user.id).maybeSingle()
  if (!profile || !['admin', 'super_admin'].includes(profile.role)) redirect(roleHomePath(profile?.role))

  const [
    { count: ordersCount },
    { count: pendingCount },
    { count: ticketCount },
    { data: plans },
    { data: recentOrders },
    { data: tickets },
    { data: siteControl },
  ] = await Promise.all([
    supabase.from('orders').select('id', { count: 'exact', head: true }),
    supabase.from('orders').select('id', { count: 'exact', head: true }).in('fulfillment_status', ['queued', 'processing', 'preparing']),
    supabase.from('support_tickets').select('id', { count: 'exact', head: true }).in('status', ['open', 'in_progress', 'waiting_customer']),
    supabase.from('plans').select('id, name, price_cents, duration_days, is_active').order('display_order'),
    supabase.from('orders').select('id, order_number, plan_name, amount_cents, fulfillment_status, created_at').order('created_at', { ascending: false }).limit(5),
    supabase.from('support_tickets').select('id, ticket_number, subject, priority, status, updated_at').in('status', ['open', 'in_progress', 'waiting_customer']).order('updated_at', { ascending: false }).limit(4),
    supabase.from('zoe_site_control').select('announcement_enabled,maintenance_enabled').eq('id', true).maybeSingle(),
  ])

  return (
    <main className="admin-layout">
      <aside className="admin-sidebar">
        <Link className="brand" href="/"><span className="brand-mark"><CirclePlay size={17} fill="currentColor" /></span><span>zoe<span className="brand-light">stream</span></span></Link>
        <p className="admin-label">ESPACE DE GESTION</p>
        <AdminNavigation role={profile.role} active="/admin" />
        <p className="admin-label">COMPTE</p>
        <Link className="admin-link" href="/account"><ShieldCheck /><span>Mon espace</span></Link>
      </aside>
      <section className="admin-content">
        <div className="admin-topbar"><span>Administration&nbsp; / &nbsp;Vue d’ensemble</span><span>{profile.display_name || user.email} · {profile.role.replace('_', ' ')}</span></div>
        <h1>Bonjour{profile.display_name ? `, ${profile.display_name}` : ''}.</h1>
        <p className="admin-subtitle">Les opérations et les demandes de votre plateforme, au même endroit.</p>

        <div className="admin-stats">
          <div className="stat-card"><span>Commandes enregistrées</span><strong>{ordersCount ?? '—'}</strong></div>
          <div className="stat-card"><span>À traiter</span><strong>{pendingCount ?? '—'}</strong></div>
          <div className="stat-card"><span>Tickets ouverts</span><strong>{ticketCount ?? '—'}</strong></div>
          <div className="stat-card"><span>Offres actives</span><strong>{plans?.filter((plan) => plan.is_active).length ?? '—'}</strong></div>
        </div>

        <nav className="admin-quick-actions" aria-label="Actions rapides">
          <Link className="admin-quick-link" href="/admin/orders"><Package size={16} /><span>Traiter les commandes</span><strong>{pendingCount ?? '—'}</strong></Link>
          <Link className="admin-quick-link" href="/admin/support"><Headset size={16} /><span>Répondre aux tickets</span><strong>{ticketCount ?? '—'}</strong></Link>
          <Link className="admin-quick-link" href="/admin/discussions"><MessageSquareText size={16} /><span>Discussions d’équipe</span><ArrowUpRight size={14} /></Link>
          <Link className="admin-quick-link" href="/admin/site"><Megaphone size={16} /><span>Annonce & maintenance</span><ArrowUpRight size={14} /></Link>
          <Link className="admin-quick-link" href="/admin/showcase"><PanelsTopLeft size={16} /><span>Mettre la sélection à jour</span><ArrowUpRight size={14} /></Link>
          <Link className="admin-quick-link" href="/admin/telegram"><Send size={16} /><span>Publier une actu Telegram</span><ArrowUpRight size={14} /></Link>
          <Link className="admin-quick-link" href="/admin/offers"><BadgeEuro size={16} /><span>Gérer les offres</span><ArrowUpRight size={14} /></Link>
        </nav>

        <section className="admin-panel">
          <div className="admin-panel-title"><h2><Settings2 size={15} /> État du site</h2><Link href="/admin/site">Gérer <span>→</span></Link></div>
          <div className="admin-dashboard-grid">
            <div className={siteControl?.maintenance_enabled ? 'admin-site-status warning' : 'admin-site-status'}>
              {siteControl?.maintenance_enabled ? <Wrench size={15} /> : <ShieldCheck size={15} />}
              <span>{siteControl?.maintenance_enabled ? 'Mode maintenance activé' : 'Site accessible aux visiteurs'}</span>
            </div>
            <div className="admin-site-status">
              {siteControl?.announcement_enabled ? <Megaphone size={15} /> : <AlertCircle size={15} />}
              <span>{siteControl?.announcement_enabled ? 'Annonce affichée sur le site' : 'Aucune annonce publiée'}</span>
            </div>
          </div>
        </section>

        <div className="admin-dashboard-grid">
          <section className="admin-panel">
            <div className="admin-panel-title"><h2>Commandes récentes</h2><Link href="/admin/orders">Voir tout <span>→</span></Link></div>
            {recentOrders?.length ? recentOrders.map((order) => (
              <article className="admin-order-row" key={order.id}>
                <span><b>{order.order_number}</b><br /><small>{order.plan_name} · {new Date(order.created_at).toLocaleDateString('fr-FR')}</small></span>
                <span>{(order.amount_cents / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</span>
                <span className="admin-badge">{order.fulfillment_status === 'delivered' ? 'Livrée' : 'À traiter'}</span>
              </article>
            )) : <div className="admin-empty">Aucune commande enregistrée pour le moment.</div>}
          </section>

          <section className="admin-panel">
            <div className="admin-panel-title"><h2><Headset size={15} /> Tickets à suivre</h2><Link href="/admin/support">Boîte de réception <span>→</span></Link></div>
            {tickets?.length ? tickets.map((ticket) => (
              <Link className="support-ticket-row" href={`/admin/support/${ticket.id}`} key={ticket.id}>
                <span><b>{ticket.subject}</b><small>{ticket.ticket_number} · {new Date(ticket.updated_at).toLocaleDateString('fr-FR')}</small></span>
                <span className="plan-status">{ticketStatus[ticket.status] ?? ticket.status}</span>
              </Link>
            )) : <div className="admin-empty">Aucun ticket en attente de traitement.</div>}
          </section>

          <section className="admin-panel">
            <div className="admin-panel-title"><h2>Offres & tarifs</h2><Link href="/admin/offers">Gérer <span>→</span></Link></div>
            {plans?.map((plan) => (
              <article className="admin-plan-row" key={plan.id}>
                <span>{plan.name}<small>{plan.duration_days} jours</small></span>
                <b>{(plan.price_cents / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</b>
                <span className={plan.is_active ? 'plan-status active' : 'plan-status'}>{plan.is_active ? 'Active' : 'Masquée'}</span>
              </article>
            ))}
          </section>

          <section className="admin-panel admin-site-tool-card">
            <div className="admin-panel-title"><h2><Megaphone size={15} /> Communication</h2><Link href="/admin/site">Ouvrir <span>→</span></Link></div>
            <p className="admin-subtitle">Publiez une annonce ou informez vos visiteurs d’une intervention en cours.</p>
            <Link className="button button-outline admin-site-tool-link" href="/admin/site"><Megaphone size={14} /> Gérer les outils du site</Link>
          </section>
        </div>
        <p className="admin-footnote"><ClipboardList size={14} /> Les données proviennent de votre base Zoe Stream.</p>
      </section>
    </main>
  )
}
