import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft, CirclePlay, MessageCircle, Send } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { replyToTicket } from './actions'

const statusLabels: Record<string, string> = { open: 'Ouvert', in_progress: 'En cours', waiting_customer: 'En attente de votre réponse', resolved: 'Traité', closed: 'Clôturé' }

export default async function SupportTicketPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const [{ id }, { error }] = await Promise.all([params, searchParams])
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  const { data: ticket } = await supabase.from('support_tickets').select('id,subject,status,category,created_at').eq('id', id).maybeSingle()
  if (!ticket) notFound()
  const { data: messages } = await supabase.from('ticket_messages').select('id,user_id,body,created_at').eq('ticket_id', id).order('created_at')
  const canReply = !['resolved', 'closed'].includes(ticket.status)
  return <main className="account-shell"><header className="account-header"><Link className="brand" href="/"><span className="brand-mark"><CirclePlay size={18} fill="currentColor"/></span><span>zoe<span className="brand-light">stream</span></span></Link><Link className="back-home" href="/account/support"><ArrowLeft size={14}/> Mes demandes</Link></header><section className="account-main support-conversation"><span className="eyebrow eyebrow-cyan"><MessageCircle size={14}/> CONVERSATION PRIVÉE</span><h1>{ticket.subject}</h1><p>Demande créée le {new Date(ticket.created_at).toLocaleDateString('fr-FR')} · Statut : {statusLabels[ticket.status] ?? ticket.status}</p>{['resolved', 'closed'].includes(ticket.status) && <div className="auth-success" role="status">Cette demande a été traitée par notre équipe. Vous pouvez consulter ici la réponse apportée.</div>}<section className="admin-panel message-list" aria-label="Messages du ticket">{messages?.length ? messages.map((message) => <article className={message.user_id === user.id ? 'support-message own' : 'support-message'} key={message.id}><div className="support-message-meta"><b>{message.user_id === user.id ? 'Vous' : 'Équipe Zoe Stream'}</b><time dateTime={message.created_at}>{new Date(message.created_at).toLocaleString('fr-FR')}</time></div><p>{message.body}</p></article>) : <div className="admin-empty">Aucun message pour le moment.</div>}</section>{canReply ? <section className="admin-panel support-compose"><h2><Send size={15}/> Répondre</h2>{error && <p className="auth-error" role="alert">Votre message n’a pas pu être envoyé.</p>}<form action={replyToTicket} className="support-form"><input type="hidden" name="ticketId" value={id}/><label className="form-field"><span>Votre message</span><textarea name="body" rows={5} maxLength={5000} required/></label><button className="button button-cyan" type="submit">Envoyer la réponse</button></form></section> : <p className="admin-footnote">Cette demande est terminée. Ouvrez une nouvelle demande si vous avez encore besoin d’aide.</p>}</section></main>
}
