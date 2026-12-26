import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { Archive, ArrowLeft, CirclePlay, MessageSquareText, Pin, PinOff, Send, ArchiveRestore, Bell } from 'lucide-react'
import { AdminNavigation, roleHomePath } from '@/components/admin-navigation'
import { DiscussionComposer } from '@/components/admin/discussion-composer'
import { DiscussionLiveRefresh } from '@/components/admin/discussion-live-refresh'
import { Message, MessageAvatar, MessageContent, MessageGroup, MessageHeader } from '@/components/ui/message'
import { MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerProvider, MessageScrollerViewport } from '@/components/ui/message-scroller'
import { markDiscussionMentionsRead, postDiscussionReply, updateDiscussionState } from '@/app/admin/discussions/actions'
import { createClient } from '@/lib/supabase/server'

const staffRoles = ['support', 'commercial', 'analyst', 'admin', 'super_admin']
const supportRoles = ['support', 'admin', 'super_admin']
const adminRoles = ['admin', 'super_admin']

function renderBody(body: string) {
  return body.split(/([@#][A-Za-z0-9_-]+)/g).map((part, index) => {
    if (part.startsWith('@')) return <span className="discussion-token-mention" key={index}>{part}</span>
    if (part.startsWith('#')) return <span className="discussion-token-reference" key={index}>{part}</span>
    return part
  })
}

export default async function AdminDiscussionThreadPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const [{ id }, { error }, supabase] = await Promise.all([params, searchParams, createClient()])
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) notFound()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (!profile || !staffRoles.includes(profile.role)) redirect(roleHomePath(profile?.role))

  const { data: discussion } = await supabase.from('admin_discussions').select('id,title,is_pinned,is_archived,created_at').eq('id', id).maybeSingle()
  if (!discussion) notFound()
  const [{ data: messages }, { data: directory }, { data: summaries }] = await Promise.all([
    supabase.from('admin_discussion_messages').select('id,author_id,author_display_name,body,created_at').eq('discussion_id', id).order('created_at', { ascending: true }).limit(150),
    supabase.rpc('get_zoe_discussion_directory'),
    supabase.rpc('get_zoe_discussion_summaries', { p_limit: 100, p_archived: discussion.is_archived }),
  ])
  const messageIds = (messages ?? []).map((message) => message.id)
  const { data: references } = messageIds.length
    ? await supabase.from('admin_discussion_references').select('message_id,reference_type,ticket_id,order_id,reference_number,target_title').in('message_id', messageIds)
    : { data: [] }
  const referencesByMessage = new Map<string, typeof references>()
  for (const reference of references ?? []) {
    const entries = referencesByMessage.get(reference.message_id) ?? []
    entries.push(reference)
    referencesByMessage.set(reference.message_id, entries)
  }
  const canSeeTickets = supportRoles.includes(profile.role)
  const canSeeOrders = adminRoles.includes(profile.role)
  const [{ data: tickets }, { data: orders }] = await Promise.all([
    canSeeTickets ? supabase.from('support_tickets').select('id,ticket_number,subject').order('updated_at', { ascending: false }).limit(60) : Promise.resolve({ data: [] }),
    canSeeOrders ? supabase.from('orders').select('id,order_number,plan_name').order('created_at', { ascending: false }).limit(60) : Promise.resolve({ data: [] }),
  ])
  const referenceSuggestions = [
    ...(tickets ?? []).map((ticket) => ({ kind: 'ticket' as const, number: ticket.ticket_number, title: ticket.subject })),
    ...(orders ?? []).map((order) => ({ kind: 'order' as const, number: order.order_number, title: order.plan_name })),
  ]
  const unreadMentions = ((summaries ?? []) as Array<{ id: string; unread_mentions: number }>).find((thread) => thread.id === id)?.unread_mentions ?? 0
  const canManage = adminRoles.includes(profile.role)

  return (
    <main className="admin-layout">
      <aside className="admin-sidebar">
        <Link className="brand" href="/"><span className="brand-mark"><CirclePlay size={17} fill="currentColor" /></span><span>zoe<span className="brand-light">stream</span></span></Link>
        <p className="admin-label">ESPACE DE GESTION</p>
        <AdminNavigation role={profile.role} active="/admin/discussions" />
      </aside>
      <section className="admin-content">
        <div className="admin-topbar"><Link className="back-home" href="/admin/discussions"><ArrowLeft size={13} /> Toutes les discussions</Link><span>{profile.role.replace('_', ' ')}</span></div>
        <DiscussionLiveRefresh userId={user.id} discussionId={id} />
        <div className="discussion-thread-header">
          <div><span className="eyebrow eyebrow-cyan"><MessageSquareText size={13} /> DISCUSSION D’ÉQUIPE</span><h1>{discussion.title}</h1><p className="admin-subtitle">{messages?.length ?? 0} message{messages?.length === 1 ? '' : 's'} · Mise à jour le {new Date(messages?.at(-1)?.created_at ?? discussion.created_at).toLocaleString('fr-FR')}</p></div>
          <div className="discussion-thread-actions">
            {unreadMentions > 0 && <form action={markDiscussionMentionsRead}><input type="hidden" name="discussionId" value={id} /><input type="hidden" name="destination" value="thread" /><button className="button button-outline button-small" type="submit"><Bell size={13} /> Marquer {unreadMentions} mention{unreadMentions === 1 ? '' : 's'} comme lues</button></form>}
            {canManage && <form action={updateDiscussionState}><input type="hidden" name="discussionId" value={id} /><input type="hidden" name="setting" value="pin" /><input type="hidden" name="enabled" value={String(!discussion.is_pinned)} /><button className="button button-outline button-small" type="submit">{discussion.is_pinned ? <PinOff size={13} /> : <Pin size={13} />}{discussion.is_pinned ? 'Désépingler' : 'Épingler'}</button></form>}
            {canManage && <form action={updateDiscussionState}><input type="hidden" name="discussionId" value={id} /><input type="hidden" name="setting" value="archive" /><input type="hidden" name="enabled" value={String(!discussion.is_archived)} /><button className="button button-outline button-small" type="submit">{discussion.is_archived ? <ArchiveRestore size={13} /> : <Archive size={13} />}{discussion.is_archived ? 'Réactiver' : 'Archiver'}</button></form>}
          </div>
        </div>
        {error && <p className="auth-error" role="alert">{error === 'send' ? 'Le message n’a pas pu être envoyé. La discussion est peut-être archivée.' : 'La mise à jour n’a pas abouti. Réessayez.'}</p>}
        {messages?.length ? (
          <MessageScrollerProvider>
            <MessageScroller className="discussion-message-scroller" aria-label="Messages de la discussion">
              <MessageScrollerViewport>
                <MessageScrollerContent className="discussion-message-stream">
                  {messages.map((message, index) => (
                    <MessageScrollerItem scrollAnchor={index === messages.length - 1} key={message.id}>
                      <MessageGroup className="w-full">
                        <Message align={message.author_id === user.id ? 'end' : 'start'} className={`discussion-message${message.author_id === user.id ? ' own' : ''}`}>
                          <MessageAvatar className="discussion-avatar" aria-hidden="true">{message.author_display_name.slice(0, 1).toUpperCase()}</MessageAvatar>
                          <MessageContent className="discussion-message-content">
                            <MessageHeader className="discussion-message-author"><b>{message.author_display_name}</b><time dateTime={message.created_at}>{new Date(message.created_at).toLocaleString('fr-FR')}</time></MessageHeader>
                            <p className="discussion-message-body">{renderBody(message.body)}</p>
                            {referencesByMessage.get(message.id)?.length ? <div className="discussion-reference-list" aria-label="Dossiers associés">{referencesByMessage.get(message.id)?.map((reference) => {
                              const href = reference.reference_type === 'ticket' && reference.ticket_id ? `/admin/support/${reference.ticket_id}` : reference.reference_type === 'order' ? `/admin/orders?q=${encodeURIComponent(reference.reference_number)}` : '#'
                              return <Link className={`discussion-reference-chip ${reference.reference_type}`} href={href} key={reference.message_id + reference.reference_number}><span>{reference.reference_type === 'ticket' ? 'Ticket' : 'Commande'} · {reference.reference_number}</span><small>{reference.target_title}</small></Link>
                            })}</div> : null}
                          </MessageContent>
                        </Message>
                      </MessageGroup>
                    </MessageScrollerItem>
                  ))}
                </MessageScrollerContent>
              </MessageScrollerViewport>
              <MessageScrollerButton aria-label="Revenir au dernier message" />
            </MessageScroller>
          </MessageScrollerProvider>
        ) : <div className="discussion-empty"><MessageSquareText size={22} /><b>Aucun message</b><span>Lancez la discussion en envoyant le premier message.</span></div>}
        {discussion.is_archived ? <div className="discussion-archived-note">Cette discussion est archivée. Seuls les administrateurs peuvent la réactiver.</div> : <section className="discussion-reply-panel" aria-label="Répondre à la discussion"><DiscussionComposer action={postDiscussionReply} staff={directory ?? []} references={referenceSuggestions} discussionId={id} /></section>}
      </section>
    </main>
  )
}
