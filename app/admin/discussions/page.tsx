import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Archive, ArrowLeft, Bell, CirclePlay, MessageSquareText, Pin, Plus, Users } from 'lucide-react'
import { AdminNavigation, roleHomePath } from '@/components/admin-navigation'
import { DiscussionComposer } from '@/components/admin/discussion-composer'
import { DiscussionLiveRefresh } from '@/components/admin/discussion-live-refresh'
import { createDiscussion, markDiscussionMentionsRead } from '@/app/admin/discussions/actions'
import { createClient } from '@/lib/supabase/server'

export const metadata = { title: 'Discussions internes | Zoe Stream' }

const staffRoles = ['support', 'commercial', 'analyst', 'admin', 'super_admin']
const supportRoles = ['support', 'admin', 'super_admin']
const adminRoles = ['admin', 'super_admin']

type DiscussionSummary = { id: string; title: string; is_pinned: boolean; last_author_display_name: string | null; last_body: string; message_count: number; last_message_at: string; unread_mentions: number }
type DiscussionMention = { mention_id: string; discussion_id: string; author_display_name: string; discussion_title: string; body: string }
type DirectoryPerson = { id: string; display_name: string; handle: string; role: string }

export default async function AdminDiscussionsPage({ searchParams }: { searchParams: Promise<{ view?: string; error?: string }> }) {
  const [{ view, error }, supabase] = await Promise.all([searchParams, createClient()])
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (!profile || !staffRoles.includes(profile.role)) redirect(roleHomePath(profile?.role))

  const isArchived = view === 'archived'
  const [threadResult, mentionsResult, directoryResult] = await Promise.all([
    supabase.rpc('get_zoe_discussion_summaries', { p_limit: 100, p_archived: isArchived }),
    supabase.rpc('get_zoe_my_discussion_mentions'),
    supabase.rpc('get_zoe_discussion_directory'),
  ])
  const threads = (threadResult.data ?? []) as DiscussionSummary[]
  const mentions = (mentionsResult.data ?? []) as DiscussionMention[]
  const staff = (directoryResult.data ?? []) as DirectoryPerson[]
  const canSeeTickets = supportRoles.includes(profile.role)
  const canSeeOrders = adminRoles.includes(profile.role)
  const [{ data: tickets }, { data: orders }] = await Promise.all([
    canSeeTickets ? supabase.from('support_tickets').select('id,ticket_number,subject').order('updated_at', { ascending: false }).limit(60) : Promise.resolve({ data: [] }),
    canSeeOrders ? supabase.from('orders').select('id,order_number,plan_name').order('created_at', { ascending: false }).limit(60) : Promise.resolve({ data: [] }),
  ])
  const references = [
    ...(tickets ?? []).map((ticket) => ({ kind: 'ticket' as const, number: ticket.ticket_number, title: ticket.subject })),
    ...(orders ?? []).map((order) => ({ kind: 'order' as const, number: order.order_number, title: order.plan_name })),
  ]
  const unreadCount = mentions.length

  return (
    <main className="admin-layout">
      <aside className="admin-sidebar">
        <Link className="brand" href="/"><span className="brand-mark"><CirclePlay size={17} fill="currentColor" /></span><span>zoe<span className="brand-light">stream</span></span></Link>
        <p className="admin-label">ESPACE DE GESTION</p>
        <AdminNavigation role={profile.role} active="/admin/discussions" />
      </aside>
      <section className="admin-content">
        <div className="admin-topbar"><Link className="back-home" href={roleHomePath(profile.role)}><ArrowLeft size={13} /> Espace de gestion</Link><span>{profile.role.replace('_', ' ')}</span></div>
        <DiscussionLiveRefresh userId={user.id} />
        <div className="discussion-heading">
          <div><span className="eyebrow eyebrow-cyan"><Users size={13} /> ÉQUIPE ZOESTREAM</span><h1>Discussions internes</h1><p className="admin-subtitle">Un espace privé pour coordonner l’équipe et faire circuler le contexte.</p></div>
          <span className="discussion-live-indicator"><i /> Équipe en direct</span>
        </div>

        {error && <p className="auth-error" role="alert">{error === 'invalid' ? 'Vérifiez les champs, puis réessayez.' : 'La discussion n’a pas pu être enregistrée.'}</p>}

        {mentions.length > 0 && (
          <section className="discussion-mentions-panel" aria-labelledby="mentions-title">
            <div className="discussion-panel-heading"><div><span className="discussion-icon violet"><Bell size={16} /></span><span><h2 id="mentions-title">Vos mentions</h2><small>{unreadCount} à lire</small></span></div><span className="discussion-unread-total">{unreadCount}</span></div>
            <div className="discussion-mentions-list">
              {mentions.map((mention) => (
                <article className="discussion-mention" key={mention.mention_id}>
                  <Link href={`/admin/discussions/${mention.discussion_id}`} className="discussion-mention-link">
                    <span><b>{mention.author_display_name}</b> vous a mentionné dans <strong>{mention.discussion_title}</strong></span>
                    <small>{mention.body.length > 110 ? `${mention.body.slice(0, 110)}…` : mention.body}</small>
                  </Link>
                  <form action={markDiscussionMentionsRead}>
                    <input type="hidden" name="discussionId" value={mention.discussion_id} />
                    <button className="discussion-read-button" type="submit" aria-label={`Marquer comme lues les mentions dans ${mention.discussion_title}`}>Marquer lu</button>
                  </form>
                </article>
              ))}
            </div>
          </section>
        )}

        {!isArchived && (
          <section className="discussion-new-panel" aria-labelledby="new-discussion-title">
            <div className="discussion-panel-heading"><div><span className="discussion-icon cyan"><Plus size={16} /></span><span><h2 id="new-discussion-title">Lancer un sujet</h2><small>Partagez le contexte, puis échangez avec l’équipe.</small></span></div></div>
            <DiscussionComposer action={createDiscussion} staff={staff} references={references} showTitle />
          </section>
        )}

        <section className="discussion-list-section" aria-labelledby="discussion-list-title">
          <div className="discussion-list-heading">
            <div><span className="eyebrow">{isArchived ? 'HISTORIQUE' : 'ESPACE COMMUN'}</span><h2 id="discussion-list-title">{isArchived ? 'Discussions archivées' : 'Sujets récents'}</h2></div>
            <Link className="discussion-filter-link" href={isArchived ? '/admin/discussions' : '/admin/discussions?view=archived'}><Archive size={14} /> {isArchived ? 'Voir les discussions actives' : 'Archives'}</Link>
          </div>
          <div className="discussion-thread-list">
            {threads.length ? threads.map((thread) => (
              <Link className="discussion-thread-row" href={`/admin/discussions/${thread.id}`} key={thread.id}>
                <span className="discussion-thread-icon"><MessageSquareText size={17} /></span>
                <span className="discussion-thread-copy"><span className="discussion-thread-title">{thread.is_pinned && <Pin size={13} aria-label="Épinglée" />}{thread.title}</span><span className="discussion-thread-preview"><b>{thread.last_author_display_name || 'Équipe'}</b> · {thread.last_body.length > 125 ? `${thread.last_body.slice(0, 125)}…` : thread.last_body}</span><span className="discussion-thread-meta"><span>{thread.message_count} message{thread.message_count === 1 ? '' : 's'}</span><span>{new Date(thread.last_message_at).toLocaleString('fr-FR')}</span></span></span>
                {thread.unread_mentions > 0 && <span className="discussion-unread-badge">{thread.unread_mentions} mention{thread.unread_mentions === 1 ? '' : 's'}</span>}
              </Link>
            )) : <div className="discussion-empty"><MessageSquareText size={22} /><b>{isArchived ? 'Aucune discussion archivée' : 'Aucun sujet pour le moment'}</b><span>{isArchived ? 'Les sujets archivés apparaîtront ici.' : 'Lancez une discussion pour commencer à échanger avec l’équipe.'}</span></div>}
          </div>
        </section>
      </section>
    </main>
  )
}
