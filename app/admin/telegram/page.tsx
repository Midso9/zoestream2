import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft, CirclePlay, CircleCheck, Send, ShieldCheck, Sparkles } from 'lucide-react'
import { AdminNavigation, roleHomePath } from '@/components/admin-navigation'
import { createClient } from '@/lib/supabase/server'
import { configureTelegramBot, publishTelegramPost } from '@/app/admin/telegram/actions'

const sentMessages: Record<string, string> = {
  promo: 'La promo a été publiée dans Telegram.',
  news: 'L’actualité a été publiée dans Telegram.',
  coming: 'L’annonce a été publiée dans Telegram.',
}

const errors: Record<string, string> = {
  setup: 'Ajoute le token du bot et la destination Telegram dans les variables Vercel avant de publier.',
  invalid: 'Vérifie le titre, le message et le bouton de destination.',
  send: 'Telegram n’a pas accepté l’envoi. Vérifie que le bot peut publier dans le canal.',
  configure: 'Telegram n’a pas pu connecter le bot. Vérifie le token et le secret du webhook.',
}

export default async function AdminTelegramPage({ searchParams }: { searchParams: Promise<{ sent?: string; configured?: string; error?: string }> }) {
  const [{ sent, configured, error }, supabase] = await Promise.all([searchParams, createClient()])
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login?next=%2Fadmin%2Ftelegram')
  const { data: profile } = await supabase.from('profiles').select('role, display_name').eq('id', user.id).maybeSingle()
  if (!profile || !['admin', 'super_admin'].includes(profile.role)) redirect(roleHomePath(profile?.role))

  const hasToken = Boolean(process.env.TELEGRAM_BOT_TOKEN)
  const hasChannel = Boolean(process.env.TELEGRAM_CHAT_ID)
  const hasWebhookSecret = Boolean(process.env.TELEGRAM_WEBHOOK_SECRET)
  const hasBotUsername = Boolean(process.env.TELEGRAM_BOT_USERNAME)
  const canPublish = hasToken && hasChannel
  const canConfigure = hasToken && hasWebhookSecret

  return (
    <main className="admin-layout">
      <aside className="admin-sidebar">
        <Link className="brand" href="/"><span className="brand-mark"><CirclePlay size={17} fill="currentColor" /></span><span>zoe<span className="brand-light">stream</span></span></Link>
        <p className="admin-label">ESPACE DE GESTION</p>
        <AdminNavigation role={profile.role} active="/admin/telegram" />
      </aside>
      <section className="admin-content">
        <div className="admin-topbar"><Link className="back-home" href="/admin"><ArrowLeft size={13} /> Tableau de bord</Link><span>{profile.display_name || user.email} · {profile.role.replace('_', ' ')}</span></div>
        <h1><Send size={24} /> Telegram & communauté</h1>
        <p className="admin-subtitle">Publie une promo ou une actualité dans ton canal, avec un accès direct à la mini-app.</p>
        {sent && sentMessages[sent] && <p className="auth-success" role="status">{sentMessages[sent]}</p>}
        {configured && <p className="auth-success" role="status">Le bot est configuré : commandes, webhook et bouton d’accès mini-app sont actifs.</p>}
        {error && errors[error] && <p className="auth-error" role="alert">{errors[error]}</p>}

        <div className="telegram-admin-grid">
          <section className="admin-panel telegram-admin-composer">
            <div className="telegram-admin-status">
              <span className={canPublish ? 'site-state active' : 'site-state warning'}><span />{canPublish ? 'Prêt à publier' : 'Connexion Telegram à finaliser'}</span>
              {hasBotUsername && <small>Bot @{process.env.TELEGRAM_BOT_USERNAME?.replace(/^@/, '')}</small>}
            </div>
            {!canPublish && <div className="telegram-admin-setup-note"><ShieldCheck size={16} /><p>Une fois le bot créé, ajoute ses réglages dans Vercel. Le token reste côté serveur et n’est jamais affiché ici.</p></div>}
            <form className="telegram-admin-form" action={publishTelegramPost}>
              <label className="form-field"><span>Type de publication</span><select name="type" defaultValue="promo"><option value="promo">🔥 Promo</option><option value="news">✨ Actualité ZoeStream</option><option value="coming">👀 À venir</option></select></label>
              <label className="form-field"><span>Titre <small>90 caractères maximum</small></span><input name="title" maxLength={90} required placeholder="Ex. Offre spéciale ce week-end" /></label>
              <label className="form-field"><span>Message <small>3 500 caractères maximum</small></span><textarea name="body" rows={7} maxLength={3500} required placeholder="Explique la promo, la nouveauté ou ce qui arrive…" /></label>
              <label className="form-field"><span>Bouton sous le message</span><select name="destination" defaultValue="offers"><option value="offers">Voir les offres</option><option value="featured">Voir la sélection du moment</option><option value="support">Parler à l’équipe</option></select></label>
              <button className="button button-cyan" type="submit" disabled={!canPublish}><Send size={15} /> Publier dans Telegram</button>
            </form>
            <p className="telegram-admin-footnote">La publication est envoyée immédiatement au canal ou groupe configuré dans <code>TELEGRAM_CHAT_ID</code>.</p>
          </section>

          <div className="telegram-admin-aside">
            <section className="admin-panel telegram-admin-setup">
              <div className="telegram-admin-heading"><span><ShieldCheck size={16} /></span><div><h2>Connexion du bot</h2><p>Une seule configuration pour activer le menu et les commandes.</p></div></div>
              <ul className="telegram-admin-checklist">
                <li className={hasToken ? 'ready' : ''}><span>{hasToken ? <CircleCheck size={15} /> : '1'}</span>Token du bot dans Vercel</li>
                <li className={hasChannel ? 'ready' : ''}><span>{hasChannel ? <CircleCheck size={15} /> : '2'}</span>Canal ou groupe configuré</li>
                <li className={hasWebhookSecret ? 'ready' : ''}><span>{hasWebhookSecret ? <CircleCheck size={15} /> : '3'}</span>Secret webhook configuré</li>
                <li className={hasBotUsername ? 'ready' : ''}><span>{hasBotUsername ? <CircleCheck size={15} /> : '4'}</span>Nom public du bot renseigné</li>
              </ul>
              <form action={configureTelegramBot}><button className="button button-outline" type="submit" disabled={!canConfigure}>Connecter la mini-app au bot</button></form>
              <p className="telegram-admin-footnote">URL mini-app : <code>https://zoestream.online/telegram</code></p>
            </section>

            <section className="admin-panel telegram-admin-ideas">
              <div className="telegram-admin-heading"><span><Sparkles size={16} /></span><div><h2>Idées qui donnent envie</h2><p>Des formats simples pour faire vivre le canal.</p></div></div>
              <ul>
                <li><b>Promo flash</b><span>Une durée courte, une offre mise en avant, un bouton vers les tarifs.</span></li>
                <li><b>La sélection du week-end</b><span>3 contenus à découvrir, renouvelés depuis le panel d’accueil.</span></li>
                <li><b>Ce qui arrive</b><span>Annonce les nouveautés avant leur mise en ligne.</span></li>
                <li><b>Conseil rapide</b><span>Une astuce d’installation ou de compatibilité par post.</span></li>
              </ul>
            </section>
          </div>
        </div>
      </section>
    </main>
  )
}
