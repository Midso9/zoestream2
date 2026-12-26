import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft, CirclePlay, Headset, Search } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { AdminNavigation, roleHomePath } from '@/components/admin-navigation'

const statusLabels: Record<string, string> = { open: 'Ouvert', in_progress: 'En cours', waiting_customer: 'En attente client', resolved: 'Résolu', closed: 'Fermé' }
const priorityLabels: Record<string, string> = { low: 'Basse', normal: 'Normale', high: 'Élevée', urgent: 'Urgente' }
const statuses = [['all', 'Tous les statuts'], ['open', 'Ouverts'], ['in_progress', 'En cours'], ['waiting_customer', 'En attente client'], ['resolved', 'Résolus'], ['closed', 'Fermés']]

export default async function AdminSupportPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const [{ status: rawStatus, q: rawQuery }, supabase] = await Promise.all([searchParams, createClient()])
  const status = statuses.some(([value]) => value === rawStatus) ? rawStatus ?? 'all' : 'all'
  const query = (rawQuery ?? '').replace(/[^\p{L}\p{N}\s-]/gu, '').trim().slice(0, 80)
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (!profile || !['support', 'admin', 'super_admin'].includes(profile.role)) redirect(roleHomePath(profile?.role))

  let ticketQuery = supabase.from('support_tickets').select('id,ticket_number,subject,category,priority,status,updated_at').order('updated_at', { ascending: false })
  if (status !== 'all') ticketQuery = ticketQuery.eq('status', status)
  if (query) ticketQuery = ticketQuery.or(`subject.ilike.%${query}%,ticket_number.ilike.%${query}%`)
  const { data: tickets } = await ticketQuery.limit(75)

  return (
    <main className="admin-layout">
      <aside className="admin-sidebar">
        <Link className="brand" href="/"><span className="brand-mark"><CirclePlay size={17} fill="currentColor" /></span><span>zoe<span className="brand-light">stream</span></span></Link>
        <p className="admin-label">ESPACE DE GESTION</p>
        <AdminNavigation role={profile.role} active="/admin/support" />
      </aside>
      <section className="admin-content">
        <div className="admin-topbar"><Link className="back-home" href="/admin"><ArrowLeft size={13} /> Tableau de bord</Link><span>{profile.role.replace('_', ' ')}</span></div>
        <h1>Support client</h1>
        <p className="admin-subtitle">Répondez aux demandes, laissez des notes d’équipe et suivez leur résolution.</p>
        <section className="admin-panel">
          <div className="admin-panel-title"><h2><Headset size={16} /> Boîte de réception</h2><span className="site-state">{tickets?.length ?? 0} résultat{tickets?.length === 1 ? '' : 's'}</span></div>
          <form className="support-ticket-filters" action="/admin/support" method="get">
            <label className="form-field"><span>Statut</span><select name="status" defaultValue={status}>{statuses.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
            <label className="form-field"><span>Recherche</span><input name="q" defaultValue={query} placeholder="Sujet ou numéro ZT-…" maxLength={80} /></label>
            <button className="button button-outline" type="submit"><Search size={13} /> Filtrer</button>
          </form>
          {tickets?.length ? tickets.map((ticket) => (
            <Link className="support-ticket-row" href={`/admin/support/${ticket.id}`} key={ticket.id}>
              <span>
                <b>{ticket.subject}</b>
                <span className="support-ticket-details"><small className="ticket-number">{ticket.ticket_number}</small><small>{ticket.category}</small><small className={`ticket-priority ${ticket.priority}`}>{priorityLabels[ticket.priority] ?? ticket.priority}</small></span>
              </span>
              <span className="support-ticket-row-meta"><span className="plan-status">{statusLabels[ticket.status] ?? ticket.status}</span><small>{new Date(ticket.updated_at).toLocaleString('fr-FR')}</small></span>
            </Link>
          )) : <div className="admin-empty">Aucun ticket ne correspond à ces filtres.</div>}
        </section>
      </section>
    </main>
  )
}
