import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft, CirclePlay, LockKeyhole, MessageCircle, Send } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { addInternalSupportNote, replyToSupportTicket, updateSupportTicketStatus } from '@/app/admin/actions'
import { AdminNavigation, roleHomePath } from '@/components/admin-navigation'

const statuses = [['open', 'Ouvert'], ['in_progress', 'En cours'], ['waiting_customer', 'En attente du client'], ['resolved', 'Résolu'], ['closed', 'Fermé']]
const priorityLabels: Record<string, string> = { low: 'Basse', normal: 'Normale', high: 'Élevée', urgent: 'Urgente' }

export default async function AdminSupportTicketPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const [{ id }, { error }] = await Promise.all([params, searchParams])
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (!profile || !['support', 'admin', 'super_admin'].includes(profile.role)) redirect(roleHomePath(profile?.role))
  const { data: ticket } = await supabase.from('support_tickets').select('id,ticket_number,subject,category,priority,status,created_at').eq('id', id).maybeSingle()
  if (!ticket) notFound()
  const { data: messages } = await supabase.from('ticket_messages').select('id,user_id,body,created_at,is_internal').eq('ticket_id', id).order('created_at')

  return (
    <main className="admin-layout">
      <aside className="admin-sidebar">
        <Link className="brand" href="/"><span className="brand-mark"><CirclePlay size={17} fill="currentColor" /></span><span>zoe<span className="brand-light">stream</span></span></Link>
        <p className="admin-label">ESPACE DE GESTION</p>
        <AdminNavigation role={profile.role} active="/admin/support" />
      </aside>
      <section className="admin-content">
        <div className="admin-topbar"><Link className="back-home" href="/admin/support"><ArrowLeft size={13} /> Boîte de réception</Link><span>{profile.role.replace('_', ' ')}</span></div>
        <h1>{ticket.subject}</h1>
        <p className="admin-subtitle"><span className="ticket-number">{ticket.ticket_number}</span> · {ticket.category} · Priorité {priorityLabels[ticket.priority] ?? ticket.priority} · Créé le {new Date(ticket.created_at).toLocaleDateString('fr-FR')}</p>
        {error && <p className="auth-error" role="alert">{error === 'reply' ? 'La réponse n’a pas pu être envoyée.' : error === 'note' ? 'La note interne n’a pas pu être enregistrée.' : 'La modification n’a pas abouti. Réessayez.'}</p>}

        <section className="admin-panel message-list" aria-label="Conversation et notes d’équipe">
          {messages?.length ? messages.map((message) => (
            <article className={`support-message${message.user_id === user.id ? ' own' : ''}${message.is_internal ? ' internal' : ''}`} key={message.id}>
              <div className="support-message-meta">
                {message.is_internal ? <span className="internal-note-label"><LockKeyhole size={12} /> Note interne · équipe</span> : <b>{message.user_id === user.id ? 'Vous · équipe' : 'Client ou équipe'}</b>}
                <time dateTime={message.created_at}>{new Date(message.created_at).toLocaleString('fr-FR')}</time>
              </div>
              <p>{message.body}</p>
            </article>
          )) : <div className="admin-empty">Aucun message pour le moment.</div>}
        </section>

        <section className="admin-panel">
          <h2>Mettre à jour le statut</h2>
          <form className="admin-status-form" action={updateSupportTicketStatus}>
            <input type="hidden" name="ticketId" value={id} />
            <label htmlFor="support-status">Statut</label>
            <select id="support-status" name="status" defaultValue={ticket.status}>{statuses.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select>
            <button className="button button-outline" type="submit">Enregistrer</button>
          </form>
        </section>

        <section className="admin-panel support-compose">
          <h2><MessageCircle size={15} /> Répondre au client</h2>
          <form className="support-form" action={replyToSupportTicket}>
            <input type="hidden" name="ticketId" value={id} />
            <label className="form-field"><span>Réponse visible par le client</span><textarea name="body" rows={5} maxLength={5000} required /></label>
            <button className="button button-cyan" type="submit"><Send size={14} /> Envoyer la réponse</button>
          </form>
        </section>

        <section className="admin-panel support-compose internal-compose">
          <h2><LockKeyhole size={15} /> Note interne</h2>
          <p className="admin-subtitle">Visible uniquement par l’équipe support et administration.</p>
          <form className="support-form" action={addInternalSupportNote}>
            <input type="hidden" name="ticketId" value={id} />
            <label className="form-field"><span>Note d’équipe</span><textarea name="body" rows={4} maxLength={5000} required /></label>
            <button className="button button-outline" type="submit"><Send size={14} /> Ajouter la note</button>
          </form>
        </section>
      </section>
    </main>
  )
}
