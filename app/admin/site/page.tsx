import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft, CirclePlay, Megaphone, ShieldCheck, Wrench } from 'lucide-react'
import { AdminNavigation, roleHomePath } from '@/components/admin-navigation'
import { createClient } from '@/lib/supabase/server'
import { saveAnnouncement, toggleMaintenance } from '@/app/admin/actions'

const savedMessages: Record<string, string> = {
  announcement: 'L’annonce a été enregistrée.',
  maintenance: 'Le mode maintenance a été mis à jour.',
}

export default async function AdminSitePage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const [{ saved, error }, supabase] = await Promise.all([searchParams, createClient()])
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (!profile || !['admin', 'super_admin'].includes(profile.role)) redirect(roleHomePath(profile?.role))
  const { data: control } = await supabase.from('zoe_site_control').select('announcement_enabled,announcement_title,announcement_body,announcement_tone,maintenance_enabled,maintenance_message,updated_at').eq('id', true).maybeSingle()

  return (
    <main className="admin-layout">
      <aside className="admin-sidebar">
        <Link className="brand" href="/"><span className="brand-mark"><CirclePlay size={17} fill="currentColor" /></span><span>zoe<span className="brand-light">stream</span></span></Link>
        <p className="admin-label">ESPACE DE GESTION</p>
        <AdminNavigation role={profile.role} active="/admin/site" />
      </aside>
      <section className="admin-content">
        <div className="admin-topbar"><Link className="back-home" href="/admin"><ArrowLeft size={13} /> Tableau de bord</Link><span>{profile.role.replace('_', ' ')}</span></div>
        <h1>Outils du site</h1>
        <p className="admin-subtitle">Publiez une information ou suspendez temporairement l’accès public.</p>
        {saved && savedMessages[saved] && <p className="auth-success" role="status">{savedMessages[saved]}</p>}
        {error && <p className="auth-error" role="alert">{error === 'invalid' ? 'Vérifiez les champs puis réessayez.' : 'La modification n’a pas abouti. Réessayez.'}</p>}

        <div className="site-control-grid">
          <section className="admin-panel site-control-card">
            <div className="site-control-heading"><span className="site-control-icon announcement"><Megaphone size={17} /></span><div><h2>Annonce du site</h2><p>Un bandeau visible sur le site hors espace d’administration.</p></div></div>
            <div className="site-control-current"><span className={control?.announcement_enabled ? 'site-state active' : 'site-state'}><span />{control?.announcement_enabled ? 'En ligne' : 'Désactivée'}</span></div>
            <form className="site-control-form" action={saveAnnouncement}>
              <label className="site-toggle"><input type="checkbox" name="enabled" defaultChecked={control?.announcement_enabled ?? false} /><span>Afficher l’annonce</span></label>
              <label className="form-field"><span>Titre <small>80 caractères maximum</small></span><input name="title" defaultValue={control?.announcement_title ?? ''} maxLength={80} /></label>
              <label className="form-field"><span>Message <small>700 caractères maximum</small></span><textarea name="body" defaultValue={control?.announcement_body ?? ''} rows={4} maxLength={700} /></label>
              <label className="form-field"><span>Style du bandeau</span><select name="tone" defaultValue={control?.announcement_tone ?? 'info'}><option value="info">Information</option><option value="success">Positif</option><option value="warning">Important</option></select></label>
              <button className="button button-cyan" type="submit">Enregistrer l’annonce</button>
            </form>
          </section>

          <section className="admin-panel site-control-card maintenance-card">
            <div className="site-control-heading"><span className="site-control-icon maintenance"><Wrench size={17} /></span><div><h2>Mode maintenance</h2><p>Bloque l’accès public sans fermer la connexion ni le panneau admin.</p></div></div>
            <div className="site-control-current"><span className={control?.maintenance_enabled ? 'site-state warning' : 'site-state'}><span />{control?.maintenance_enabled ? 'Maintenance activée' : 'Site accessible'}</span></div>
            <form className="site-control-form" action={toggleMaintenance}>
              <input type="hidden" name="enabled" value={control?.maintenance_enabled ? 'false' : 'true'} />
              <label className="form-field"><span>Message présenté aux visiteurs</span><textarea name="message" defaultValue={control?.maintenance_message ?? 'Nous effectuons une courte maintenance. Merci de revenir dans quelques instants.'} rows={5} minLength={5} maxLength={500} required /></label>
              <button className={control?.maintenance_enabled ? 'button button-outline' : 'button button-cyan'} type="submit">{control?.maintenance_enabled ? 'Désactiver la maintenance' : 'Activer la maintenance'}</button>
            </form>
            <p className="site-control-note"><ShieldCheck size={14} /> Les routes d’administration, de connexion et les API restent accessibles.</p>
          </section>
        </div>
      </section>
    </main>
  )
}
