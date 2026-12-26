import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft, CirclePlay, LifeBuoy, MessageCircle, Plus } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { createSupportTicket } from './actions'

const categories = [['connection','Connexion'],['credentials','Identifiants'],['payment','Paiement'],['order','Commande'],['renewal','Renouvellement'],['general','Question générale'],['other','Autre']]
const statusLabel: Record<string,string> = { open: 'Ouvert', in_progress: 'En cours', waiting_customer: 'En attente de votre réponse', resolved: 'Résolu', closed: 'Fermé' }

export default async function SupportPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  const { data: tickets } = await supabase.from('support_tickets').select('id,subject,category,status,created_at,updated_at').order('updated_at', { ascending: false }).limit(50)
  return <main className="account-shell"><header className="account-header"><Link className="brand" href="/"><span className="brand-mark"><CirclePlay size={18} fill="currentColor"/></span><span>zoe<span className="brand-light">stream</span></span></Link><Link className="back-home" href="/account"><ArrowLeft size={14}/> Mon espace</Link></header><section className="account-main"><span className="eyebrow eyebrow-cyan">ASSISTANCE PERSONNELLE</span><h1>Votre support.</h1><p>Retrouvez vos échanges privés avec notre équipe et ouvrez un nouveau ticket.</p><section className="admin-panel"><h2><MessageCircle size={16}/> Mes demandes</h2>{tickets?.length ? tickets.map((ticket) => <Link className="support-ticket-row" href={`/account/support/${ticket.id}`} key={ticket.id}><span><b>{ticket.subject}</b><small>{categories.find(([key]) => key === ticket.category)?.[1] ?? ticket.category} · {new Date(ticket.updated_at).toLocaleDateString('fr-FR')}</small></span><span className="plan-status">{statusLabel[ticket.status] ?? ticket.status}</span></Link>) : <div className="admin-empty"><LifeBuoy size={18}/> Vous n’avez pas encore de demande.</div>}</section><section className="admin-panel support-compose" id="new-ticket"><h2><Plus size={16}/> Nouvelle demande</h2>{error && <p className="auth-error" role="alert">{error === 'invalid' ? 'Vérifiez le sujet (3 à 160 caractères) et le message (jusqu’à 5 000 caractères).' : 'La demande n’a pas pu être créée. Réessayez.'}</p>}<form action={createSupportTicket} className="support-form"><label className="form-field"><span>Sujet</span><input name="subject" minLength={3} maxLength={160} required/></label><label className="form-field"><span>Type de demande</span><select name="category" defaultValue="general">{categories.map(([value,label]) => <option value={value} key={value}>{label}</option>)}</select></label><label className="form-field"><span>Votre message</span><textarea name="body" rows={5} maxLength={5000} required/></label><button className="button button-cyan" type="submit">Envoyer ma demande</button></form></section></section></main>
}
